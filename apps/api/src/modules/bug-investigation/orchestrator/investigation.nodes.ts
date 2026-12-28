import crypto from "crypto";
import { prisma } from "@repomate/database";
import type { InvestigationStageId, TimelineEvent } from "@repomate/shared";
import { analysisService } from "../analysis/analysis.service";
import { contextRetrievalService } from "../analysis/context-retrieval.service";
import { impactService } from "../impact/impact.service";
import { issueService } from "../issues/issue.service";
import { sanitizeInvestigationError } from "../utils/error-handler";
import { validateCodeEvidence } from "../utils/evidence-validator";
import {
  INVESTIGATION_STAGE_DEFINITIONS,
  type InvestigationGraphState,
} from "./investigation.state";

export type ProgressCallback = (investigationId: string) => Promise<void>;

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<{ result: T; attempts: number }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const result = await fn();
      return { result, attempts: attempt };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
  }
  throw lastError;
}

function makeTimelineEvent(
  stageId: InvestigationStageId,
  title: string,
  detail: string,
  type: TimelineEvent["type"] = "info"
): TimelineEvent {
  return {
    id: `evt-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    stageId,
    title,
    detail,
    type,
  };
}

export function createInvestigationNodes(onProgress: ProgressCallback) {
  const runStage = async <T>(
    state: InvestigationGraphState,
    stageId: InvestigationStageId,
    progressPct: number,
    inputSummary: Record<string, unknown>,
    fn: () => Promise<{ data: T; summary: string; outputSummary: Record<string, unknown> }>
  ): Promise<{ ok: true; data: T; timelineEvent: TimelineEvent } | { ok: false; error: string }> => {
    if (state.failedStage) {
      return { ok: false, error: state.errorMessage ?? "Previous stage failed" };
    }

    const startedAt = new Date();
    await prisma.investigationStage.update({
      where: {
        investigationId_stageKey: {
          investigationId: state.investigationId,
          stageKey: stageId,
        },
      },
      data: {
        status: "running",
        startedAt,
        input: inputSummary as object,
      },
    });

    await prisma.bugInvestigation.update({
      where: { id: state.investigationId },
      data: {
        status: "running",
        currentStage: stageId,
      },
    });
    await onProgress(state.investigationId);

    try {
      const { result, attempts } = await withRetry(fn, 2);
      const completedAt = new Date();

      await prisma.investigationStage.update({
        where: {
          investigationId_stageKey: {
            investigationId: state.investigationId,
            stageKey: stageId,
          },
        },
        data: {
          status: "completed",
          attemptCount: attempts,
          message: result.summary,
          output: result.outputSummary as object,
          completedAt,
        },
      });

      const stageDef = INVESTIGATION_STAGE_DEFINITIONS.find((s) => s.id === stageId);
      const timelineEvent = makeTimelineEvent(
        stageId,
        stageDef?.name ?? stageId,
        result.summary,
        "success"
      );

      const nextTimeline = [...state.timeline, timelineEvent];
      await prisma.bugInvestigation.update({
        where: { id: state.investigationId },
        data: {
          progress: progressPct,
          timeline: nextTimeline as unknown as object[],
        },
      });
      await onProgress(state.investigationId);

      return { ok: true, data: result.data, timelineEvent };
    } catch (err) {
      const safeError = sanitizeInvestigationError(err);
      const completedAt = new Date();

      await prisma.investigationStage.update({
        where: {
          investigationId_stageKey: {
            investigationId: state.investigationId,
            stageKey: stageId,
          },
        },
        data: {
          status: "failed",
          errorMessage: safeError,
          message: safeError,
          completedAt,
        },
      });

      const timelineEvent = makeTimelineEvent(stageId, `${stageId} failed`, safeError, "error");
      const nextTimeline = [...state.timeline, timelineEvent];

      await prisma.bugInvestigation.update({
        where: { id: state.investigationId },
        data: {
          status: "failed",
          errorMessage: safeError,
          timeline: nextTimeline as unknown as object[],
          completedAt,
        },
      });

      await prisma.gitHubIssue.update({
        where: { id: state.issueId },
        data: { investigationStatus: "failed" },
      });

      await onProgress(state.investigationId);
      return { ok: false, error: safeError };
    }
  };

  return {
    async issueRetrievalNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "issue_retrieval",
        10,
        { issueId: state.issueId, repositoryId: state.repositoryId },
        async () => {
          const issue = await issueService.getIssueById(state.issueId);
          const comments = await issueService.getIssueComments(issue.repositoryId, issue.number);
          return {
            data: {
              issue,
              comments: comments.map((c) => ({ author: c.author, body: c.body })),
            },
            summary: `Retrieved issue #${issue.number} with ${comments.length} comment(s).`,
            outputSummary: { issueNumber: issue.number, commentsCount: comments.length },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "issue_retrieval" as const, errorMessage: res.error };
      }

      return {
        repositoryId: res.data.issue.repositoryId,
        issueTitle: res.data.issue.title,
        issueDescription: res.data.issue.description,
        issueLabels: res.data.issue.labels,
        issueErrorLogs: res.data.issue.errorLogs,
        comments: res.data.comments,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async issueUnderstandingNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "issue_understanding",
        20,
        { title: state.issueTitle },
        async () => {
          const signals = contextRetrievalService.extractIssueSignals({
            title: state.issueTitle,
            description: state.issueDescription,
            errorLogs: state.issueErrorLogs,
            comments: state.comments,
          });
          return {
            data: signals,
            summary: `Extracted ${signals.symptoms.length} symptom(s) and ${signals.keywords.length} keyword(s).`,
            outputSummary: {
              symptomsCount: signals.symptoms.length,
              mentionedFiles: signals.mentionedFiles,
            },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "issue_understanding" as const, errorMessage: res.error };
      }

      return {
        signals: res.data,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async repoContextRetrievalNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "repo_context_retrieval",
        35,
        { repositoryId: state.repositoryId },
        async () => {
          const context = await contextRetrievalService.retrieveRepositoryContext({
            repositoryId: state.repositoryId,
            title: state.issueTitle,
            description: state.issueDescription,
            errorLogs: state.issueErrorLogs,
            comments: state.comments,
          });
          return {
            data: context,
            summary: `Retrieved ${context.semanticMatches.length} semantic code match(es) across ${context.totalRepositoryFiles} indexed files.`,
            outputSummary: {
              semanticMatches: context.semanticMatches.length,
              indexedFilesLoaded: context.indexedFiles.size,
            },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "repo_context_retrieval" as const, errorMessage: res.error };
      }

      return {
        context: res.data,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async relevantCodeIdentificationNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "relevant_code_identification",
        48,
        { matchesCount: state.context?.semanticMatches.length ?? 0 },
        async () => {
          const candidateFiles = Array.from(
            new Set((state.context?.semanticMatches ?? []).map((m) => m.filePath))
          ).slice(0, 10);
          return {
            data: candidateFiles,
            summary: `Identified ${candidateFiles.length} candidate file(s) and ${state.context?.relevantFunctions.length ?? 0} symbol(s).`,
            outputSummary: { candidateFiles },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "relevant_code_identification" as const, errorMessage: res.error };
      }

      return {
        candidateFiles: res.data,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async bugAnalysisNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "bug_analysis",
        62,
        { candidateFiles: state.candidateFiles },
        async () => {
          if (!state.context || !state.signals) {
            throw new Error("Missing repository context or issue signals");
          }
          const result = await analysisService.analyzeBug({
            issueTitle: state.issueTitle,
            issueDescription: state.issueDescription,
            labels: state.issueLabels,
            comments: state.comments,
            signals: state.signals,
            context: state.context,
          });
          return {
            data: result,
            summary: `Generated bug analysis report (confidence ${result.analysis.confidenceLevel}%).`,
            outputSummary: {
              confidenceLevel: result.analysis.confidenceLevel,
              relevantFilesCount: result.analysis.relevantFiles.length,
            },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "bug_analysis" as const, errorMessage: res.error };
      }

      return {
        analysis: res.data.analysis,
        analysisEvidence: res.data.verifiedEvidence,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async rootCauseDetectionNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "root_cause_detection",
        75,
        { problemSummary: state.analysis?.problemSummary ?? "" },
        async () => {
          if (!state.context || !state.analysis) {
            throw new Error("Missing context or bug analysis");
          }
          const rootCause = await analysisService.detectRootCause({
            issueTitle: state.issueTitle,
            issueDescription: state.issueDescription,
            problemSummary: state.analysis.problemSummary,
            context: state.context,
          });
          return {
            data: rootCause,
            summary: rootCause.insufficientEvidence
              ? "Marked root cause as insufficient-evidence."
              : `Identified candidate root cause in ${rootCause.primaryFile || "repository"}.`,
            outputSummary: {
              primaryFile: rootCause.primaryFile,
              confidenceLevel: rootCause.confidenceLevel,
              insufficientEvidence: rootCause.insufficientEvidence,
            },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "root_cause_detection" as const, errorMessage: res.error };
      }

      return {
        rootCause: res.data,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async evidenceValidationNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "evidence_validation",
        84,
        { citationsCount: state.rootCause?.citations.length ?? 0 },
        async () => {
          if (!state.context || !state.rootCause) {
            throw new Error("Missing context or root cause output");
          }
          const validation = validateCodeEvidence(
            state.rootCause.citations,
            state.context.indexedFiles,
            state.context.knownSymbolsByFile
          );
          return {
            data: validation,
            summary: `Evidence validation status: ${validation.status} (${validation.verifiedEvidence.length} verified, ${validation.rejectedCount} rejected).`,
            outputSummary: {
              status: validation.status,
              verifiedCount: validation.verifiedEvidence.length,
              rejectedCount: validation.rejectedCount,
            },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "evidence_validation" as const, errorMessage: res.error };
      }

      return {
        verifiedRootCauseEvidence: res.data.verifiedEvidence,
        evidenceStatus: res.data.status,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async affectedModuleIdentificationNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "affected_module_identification",
        92,
        { seedFiles: state.candidateFiles },
        async () => {
          const seedFiles = Array.from(
            new Set([
              ...(state.rootCause?.primaryFile ? [state.rootCause.primaryFile] : []),
              ...state.candidateFiles,
            ])
          ).filter((f) => state.context?.indexedFiles.has(f));

          const impact = await impactService.computeImpactFromDependencyGraph({
            repositoryId: state.repositoryId,
            seedFiles,
          });
          return {
            data: impact,
            summary: `Identified ${impact.modules.length} potentially affected module(s) from dependency graph.`,
            outputSummary: {
              modulesCount: impact.modules.length,
              edgesCount: impact.graphEdges.length,
            },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "affected_module_identification" as const, errorMessage: res.error };
      }

      return {
        affectedModules: res.data.modules,
        impactGraphNodes: res.data.graphNodes,
        impactGraphEdges: res.data.graphEdges,
        timeline: [...state.timeline, res.timelineEvent],
      };
    },

    async reportGenerationNode(state: InvestigationGraphState) {
      const res = await runStage(
        state,
        "report_generation",
        100,
        { investigationId: state.investigationId },
        async () => {
          if (!state.analysis || !state.rootCause) {
            throw new Error("Cannot generate report without analysis and root cause results");
          }

          await prisma.bugAnalysisReport.upsert({
            where: { investigationId: state.investigationId },
            update: {
              problemSummary: state.analysis.problemSummary,
              observedSymptoms: state.analysis.observedSymptoms,
              technicalObservations: state.analysis.technicalObservations,
              relevantFiles: state.analysis.relevantFiles,
              relevantFunctions: state.analysis.relevantFunctions,
              codeEvidence: state.analysisEvidence as unknown as object[],
              aiHypotheses: state.analysis.aiHypotheses as unknown as object[],
              confidenceLevel: state.analysis.confidenceLevel,
              insufficientEvidence: state.analysis.insufficientEvidence,
              generatedAt: new Date(),
            },
            create: {
              investigationId: state.investigationId,
              issueId: state.issueId,
              repositoryId: state.repositoryId,
              problemSummary: state.analysis.problemSummary,
              observedSymptoms: state.analysis.observedSymptoms,
              technicalObservations: state.analysis.technicalObservations,
              relevantFiles: state.analysis.relevantFiles,
              relevantFunctions: state.analysis.relevantFunctions,
              codeEvidence: state.analysisEvidence as unknown as object[],
              aiHypotheses: state.analysis.aiHypotheses as unknown as object[],
              confidenceLevel: state.analysis.confidenceLevel,
              insufficientEvidence: state.analysis.insufficientEvidence,
            },
          });

          const isInsufficient =
            state.rootCause.insufficientEvidence ||
            state.evidenceStatus === "insufficient_evidence";

          await prisma.rootCauseReport.upsert({
            where: { investigationId: state.investigationId },
            update: {
              summary: state.rootCause.summary,
              explanation: state.rootCause.explanation,
              primaryFile: state.rootCause.primaryFile,
              primaryFunction: state.rootCause.primaryFunction,
              howItOccurs: state.rootCause.howItOccurs,
              triggeringConditions: state.rootCause.triggeringConditions,
              confidenceLevel: isInsufficient ? Math.min(state.rootCause.confidenceLevel, 35) : state.rootCause.confidenceLevel,
              evidenceVerificationStatus: state.evidenceStatus,
              insufficientEvidence: isInsufficient,
              evidence: state.verifiedRootCauseEvidence as unknown as object[],
              flow: {
                reportedIssue: state.issueTitle,
                symptoms: state.analysis.observedSymptoms,
                relevantCode: state.rootCause.primaryFile || state.candidateFiles[0] || "N/A",
                rootCause: state.rootCause.summary,
              },
              generatedAt: new Date(),
            },
            create: {
              investigationId: state.investigationId,
              issueId: state.issueId,
              repositoryId: state.repositoryId,
              summary: state.rootCause.summary,
              explanation: state.rootCause.explanation,
              primaryFile: state.rootCause.primaryFile,
              primaryFunction: state.rootCause.primaryFunction,
              howItOccurs: state.rootCause.howItOccurs,
              triggeringConditions: state.rootCause.triggeringConditions,
              confidenceLevel: isInsufficient ? Math.min(state.rootCause.confidenceLevel, 35) : state.rootCause.confidenceLevel,
              evidenceVerificationStatus: state.evidenceStatus,
              insufficientEvidence: isInsufficient,
              evidence: state.verifiedRootCauseEvidence as unknown as object[],
              flow: {
                reportedIssue: state.issueTitle,
                symptoms: state.analysis.observedSymptoms,
                relevantCode: state.rootCause.primaryFile || state.candidateFiles[0] || "N/A",
                rootCause: state.rootCause.summary,
              },
            },
          });

          await prisma.affectedModule.deleteMany({
            where: { investigationId: state.investigationId },
          });

          if (state.affectedModules.length > 0) {
            await prisma.affectedModule.createMany({
              data: state.affectedModules.map((mod) => ({
                investigationId: state.investigationId,
                issueId: state.issueId,
                repositoryId: state.repositoryId,
                name: mod.name,
                filePath: mod.filePath,
                description: mod.description,
                whyAffected: mod.whyAffected,
                impactLevel: mod.impactLevel,
                dependencyType: mod.dependencyType,
                relatedDependencies: mod.relatedDependencies,
                relatedFunctions: mod.relatedFunctions,
                evidence: mod.evidence,
              })),
            });
          }

          await prisma.bugInvestigation.update({
            where: { id: state.investigationId },
            data: {
              status: "completed",
              progress: 100,
              completedAt: new Date(),
            },
          });

          await prisma.gitHubIssue.update({
            where: { id: state.issueId },
            data: {
              investigationStatus: "completed",
              status: "investigated",
            },
          });

          return {
            data: true,
            summary: "Persisted investigation analysis, root cause, and impact reports.",
            outputSummary: { status: "completed" },
          };
        }
      );

      if (!res.ok) {
        return { failedStage: "report_generation" as const, errorMessage: res.error };
      }

      return {
        timeline: [...state.timeline, res.timelineEvent],
      };
    },
  };
}
