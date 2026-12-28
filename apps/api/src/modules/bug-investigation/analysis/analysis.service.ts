import { z } from "zod";
import {
  aiBugAnalysisOutputSchema,
  aiRootCauseOutputSchema,
  type BugAnalysisReport,
  type CodeEvidence,
} from "@repomate/shared";
import { prisma } from "@repomate/database";
import { env } from "../../../config/env";
import { NotFoundError } from "../../../utils/errors";
import { logger } from "../../../utils/logger";
import { validateCodeEvidence } from "../utils/evidence-validator";
import { buildBugAnalysisPrompt, buildRootCausePrompt } from "./analysis.prompt";
import type {
  LlmAnalysisOutput,
  LlmRootCauseOutput,
  ParsedIssueSignals,
  RetrievedBugContext,
} from "./analysis.types";

export class AnalysisService {
  public async invokeStructuredLlm<T>(prompt: string, schema: z.ZodSchema<T>): Promise<T | null> {
    if (env.GEMINI_API_KEY) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(40000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.2,
              },
            }),
          }
        );

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = schema.safeParse(JSON.parse(rawText));
            if (parsed.success) return parsed.data;
          }
        }
      } catch (err) {
        logger.warn("Gemini structured analysis call failed", {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    if (env.OPENAI_API_KEY) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          },
          signal: AbortSignal.timeout(40000),
          body: JSON.stringify({
            model: env.OPENAI_CHAT_MODEL,
            response_format: { type: "json_object" },
            temperature: 0.2,
            messages: [
              { role: "system", content: "Return strictly valid JSON." },
              { role: "user", content: prompt },
            ],
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const rawText = data.choices?.[0]?.message?.content;
          if (rawText) {
            const parsed = schema.safeParse(JSON.parse(rawText));
            if (parsed.success) return parsed.data;
          }
        }
      } catch (err) {
        logger.warn("OpenAI structured analysis call failed", {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return null;
  }

  public async analyzeBug(params: {
    issueTitle: string;
    issueDescription: string;
    labels: string[];
    comments: Array<{ author: string; body: string }>;
    signals: ParsedIssueSignals;
    context: RetrievedBugContext;
  }): Promise<{ analysis: LlmAnalysisOutput; verifiedEvidence: CodeEvidence[] }> {
    const prompt = buildBugAnalysisPrompt({
      title: params.issueTitle,
      description: params.issueDescription,
      labels: params.labels,
      comments: params.comments,
      context: params.context,
    });

    const llmResult = await this.invokeStructuredLlm(prompt, aiBugAnalysisOutputSchema);

    const citations = params.context.semanticMatches.slice(0, 6).map((m) => ({
      filePath: m.filePath,
      functionName: m.symbolName,
      startLine: m.lineStart,
      endLine: m.lineEnd,
      relevanceReason: m.reason,
    }));

    const validation = validateCodeEvidence(
      citations,
      params.context.indexedFiles,
      params.context.knownSymbolsByFile
    );

    if (llmResult) {
      const validFiles = (llmResult.relevantFiles ?? []).filter((f) =>
        params.context.indexedFiles.has(f)
      );
      return {
        analysis: {
          problemSummary: llmResult.problemSummary,
          observedSymptoms: llmResult.observedSymptoms ?? [],
          technicalObservations: llmResult.technicalObservations ?? [],
          relevantFiles:
            validFiles.length > 0
              ? validFiles
              : Array.from(new Set(validation.verifiedEvidence.map((e) => e.filePath))),
          relevantFunctions: llmResult.relevantFunctions ?? [],
          aiHypotheses: (llmResult.aiHypotheses ?? []).map((h, idx) => ({
            id: h.id ?? `hyp-${idx + 1}`,
            title: h.title,
            description: h.description,
            likelihood: h.likelihood ?? "medium",
          })),
          confidenceLevel: llmResult.confidenceLevel,
          insufficientEvidence:
            Boolean(llmResult.insufficientEvidence) || validation.verifiedEvidence.length === 0,
        },
        verifiedEvidence: validation.verifiedEvidence,
      };
    }

    const topFiles = Array.from(new Set(validation.verifiedEvidence.map((e) => e.filePath)));
    const insufficient = validation.verifiedEvidence.length === 0;

    return {
      analysis: {
        problemSummary: insufficient
          ? `Insufficient indexed code evidence found for "${params.issueTitle}". Index the repository or provide more details.`
          : `Potential defect related to "${params.issueTitle}" centered around ${topFiles[0]}.`,
        observedSymptoms: params.signals.symptoms,
        technicalObservations: insufficient
          ? [
              `Searched ${params.context.totalRepositoryFiles} indexed files with query "${params.context.searchQuery}".`,
              "No verified code matches met evidence requirements.",
            ]
          : validation.verifiedEvidence.slice(0, 4).map(
              (ev) =>
                `Verified match in ${ev.filePath}${ev.functionName ? ` (${ev.functionName})` : ""} lines ${ev.startLine}-${ev.endLine}: ${ev.relevanceReason}`
            ),
        relevantFiles: topFiles,
        relevantFunctions: params.context.relevantFunctions.slice(0, 10),
        aiHypotheses: insufficient
          ? []
          : [
              {
                id: "hyp-1",
                title: `Issue may originate in ${topFiles[0]}`,
                description: `Semantic retrieval matched ${validation.verifiedEvidence.length} code section(s) aligned with the reported symptoms.`,
                likelihood: validation.verifiedEvidence.length >= 2 ? "high" : "medium",
              },
            ],
        confidenceLevel: insufficient ? 20 : Math.min(82, 45 + validation.verifiedEvidence.length * 8),
        insufficientEvidence: insufficient,
      },
      verifiedEvidence: validation.verifiedEvidence,
    };
  }

  public async detectRootCause(params: {
    issueTitle: string;
    issueDescription: string;
    problemSummary: string;
    context: RetrievedBugContext;
  }): Promise<LlmRootCauseOutput> {
    const prompt = buildRootCausePrompt({
      title: params.issueTitle,
      description: params.issueDescription,
      problemSummary: params.problemSummary,
      context: params.context,
    });

    const llmResult = await this.invokeStructuredLlm(prompt, aiRootCauseOutputSchema);
    if (llmResult) {
      return {
        summary: llmResult.summary,
        explanation: llmResult.explanation,
        primaryFile: llmResult.primaryFile ?? "",
        primaryFunction: llmResult.primaryFunction ?? "",
        howItOccurs: llmResult.howItOccurs ?? "",
        triggeringConditions: llmResult.triggeringConditions ?? [],
        confidenceLevel: llmResult.confidenceLevel,
        insufficientEvidence: Boolean(llmResult.insufficientEvidence),
        citations: llmResult.citations ?? [],
      };
    }

    const topMatches = params.context.semanticMatches.slice(0, 4);
    const primary = topMatches[0];
    const insufficient = !primary || params.context.indexedFiles.size === 0;

    return {
      summary: insufficient
        ? "Insufficient evidence in indexed source files to determine a verified root cause."
        : `Potential root cause in ${primary.filePath} (${primary.symbolName})`,
      explanation: insufficient
        ? `Analyzed ${params.context.totalRepositoryFiles} indexed files, but could not verify a definitive root cause from available code snippets.`
        : `Based on semantic code retrieval and symbol analysis, ${primary.symbolName} in ${primary.filePath} (lines ${primary.lineStart}-${primary.lineEnd}) is the primary candidate matching the reported issue symptoms.`,
      primaryFile: primary?.filePath ?? "",
      primaryFunction: primary?.symbolName ?? "",
      howItOccurs: insufficient
        ? "Insufficient code evidence to trace the failure execution path."
        : `Execution enters ${primary.symbolName} in ${primary.filePath}, where the reported failure condition may be triggered.`,
      triggeringConditions: insufficient
        ? []
        : [`Invocation of ${primary.symbolName} under the conditions described in "${params.issueTitle}".`],
      confidenceLevel: insufficient ? 20 : Math.min(80, Math.round((primary.score || 0.6) * 85)),
      insufficientEvidence: insufficient,
      citations: topMatches.map((m) => ({
        filePath: m.filePath,
        functionName: m.symbolName,
        startLine: m.lineStart,
        endLine: m.lineEnd,
        relevanceReason: m.reason,
      })),
    };
  }

  public async getAnalysisReportByIssueId(issueId: string): Promise<BugAnalysisReport> {
    const report = await prisma.bugAnalysisReport.findFirst({
      where: { issueId },
      orderBy: { generatedAt: "desc" },
    });

    if (!report) {
      throw new NotFoundError(`Bug analysis report for issue "${issueId}" not found`);
    }

    return {
      issueId: report.issueId,
      repositoryId: report.repositoryId,
      problemSummary: report.problemSummary,
      observedSymptoms: (report.observedSymptoms as string[]) ?? [],
      technicalObservations: (report.technicalObservations as string[]) ?? [],
      relevantFiles: (report.relevantFiles as string[]) ?? [],
      relevantFunctions: (report.relevantFunctions as string[]) ?? [],
      codeEvidence: (report.codeEvidence as unknown as BugAnalysisReport["codeEvidence"]) ?? [],
      aiHypotheses: (report.aiHypotheses as unknown as BugAnalysisReport["aiHypotheses"]) ?? [],
      confidenceLevel: report.confidenceLevel,
      insufficientEvidence: report.insufficientEvidence,
      generatedAt: report.generatedAt.toISOString(),
    };
  }
}

export const analysisService = new AnalysisService();
