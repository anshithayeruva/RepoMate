import { prisma } from "@repomate/database";
import {
  aiProposedFixOutputSchema,
  type DiffLine,
  type ProposedFix,
} from "@repomate/shared";
import { BadRequestError, NotFoundError } from "../../../utils/errors";
import { analysisService } from "../../bug-investigation/analysis/analysis.service";
import { dependencyService } from "../../dependencies/dependency.service";
import { diffService } from "../code-changes/diff.service";
import { validateProposedPatch } from "../utils/patch-validator";
import { buildFixGenerationPrompt } from "./fix.prompt";
import type { LlmProposedFixOutput } from "./fix.types";

function mapDbFixToDto(row: {
  id: string;
  investigationId: string;
  issueId: string;
  repositoryId: string;
  version: number;
  title: string;
  summary: string;
  rootCauseSummary: string;
  explanation: string;
  potentialRisks: unknown;
  confidenceLevel: number;
  status: string;
  progress: number;
  approvalStatus: string;
  reviewedBy: string | null;
  reviewedAt: Date | null;
  reviewComment: string | null;
  appliedByBackend: boolean;
  createdAt: Date;
  updatedAt: Date;
  files: Array<{
    id: string;
    filePath: string;
    changeType: string;
    summary: string;
    aiExplanation: string;
    language: string;
    additions: number;
    deletions: number;
    previousCode: string;
    proposedCode: string;
    unifiedDiff: string;
    lines: unknown;
  }>;
}): ProposedFix {
  return {
    id: row.id,
    investigationId: row.investigationId,
    issueId: row.issueId,
    repositoryId: row.repositoryId,
    version: row.version,
    title: row.title,
    summary: row.summary,
    rootCauseSummary: row.rootCauseSummary,
    explanation: row.explanation,
    potentialRisks: Array.isArray(row.potentialRisks) ? (row.potentialRisks as string[]) : [],
    confidenceLevel: row.confidenceLevel,
    status: row.status as ProposedFix["status"],
    progress: row.progress,
    files: row.files.map((f) => ({
      id: f.id,
      filePath: f.filePath,
      changeType: f.changeType as "modified" | "added" | "deleted",
      summary: f.summary,
      aiExplanation: f.aiExplanation,
      diff: {
        filePath: f.filePath,
        language: f.language,
        additions: f.additions,
        deletions: f.deletions,
        previousCode: f.previousCode,
        proposedCode: f.proposedCode,
        unifiedDiff: f.unifiedDiff,
        lines: Array.isArray(f.lines) ? (f.lines as unknown as DiffLine[]) : [],
      },
    })),
    approval: {
      status: row.approvalStatus as "pending" | "approved" | "rejected",
      reviewedBy: row.reviewedBy ?? undefined,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : undefined,
      comment: row.reviewComment ?? undefined,
      appliedByBackend: row.appliedByBackend,
    },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class FixService {
  public async listFixes(filter: { issueId?: string; investigationId?: string } = {}): Promise<ProposedFix[]> {
    const where: Record<string, unknown> = {};
    if (filter.issueId) where.issueId = filter.issueId;
    if (filter.investigationId) where.investigationId = filter.investigationId;

    const rows = await prisma.proposedFix.findMany({
      where,
      include: { files: true },
      orderBy: { createdAt: "desc" },
    });

    return rows.map(mapDbFixToDto);
  }

  public async getFixById(fixId: string): Promise<ProposedFix> {
    const row = await prisma.proposedFix.findUnique({
      where: { id: fixId },
      include: { files: true },
    });

    if (!row) {
      throw new NotFoundError(`Proposed fix "${fixId}" not found`);
    }

    return mapDbFixToDto(row);
  }

  public async generateFixForInvestigation(
    investigationId: string,
    version = 1
  ): Promise<ProposedFix> {
    const investigation = await prisma.bugInvestigation.findUnique({
      where: { id: investigationId },
      include: {
        issue: true,
        analysisReport: true,
        rootCauseReport: true,
      },
    });

    if (!investigation) {
      throw new NotFoundError(`Investigation "${investigationId}" not found`);
    }

    const candidatePaths = new Set<string>();
    if (investigation.rootCauseReport?.primaryFile) {
      candidatePaths.add(investigation.rootCauseReport.primaryFile);
    }
    const relevantFiles = Array.isArray(investigation.analysisReport?.relevantFiles)
      ? (investigation.analysisReport.relevantFiles as string[])
      : [];
    for (const f of relevantFiles.slice(0, 4)) {
      candidatePaths.add(f);
    }

    const dbFiles = await prisma.indexedFile.findMany({
      where: {
        repositoryId: investigation.repositoryId,
        ...(candidatePaths.size > 0 ? { path: { in: Array.from(candidatePaths) } } : {}),
      },
      take: 5,
      select: { path: true, language: true, content: true },
    });

    if (dbFiles.length === 0) {
      throw new BadRequestError(
        "No indexed source files available to generate a targeted fix. Index the repository first."
      );
    }

    const existingRepoFiles = await prisma.indexedFile.findMany({
      where: { repositoryId: investigation.repositoryId },
      select: { path: true },
    });
    const existingPathSet = new Set(existingRepoFiles.map((f) => f.path));
    const fileContentMap = new Map(dbFiles.map((f) => [f.path, f]));

    let depsSummary: string[] = [];
    try {
      const primary = investigation.rootCauseReport?.primaryFile || dbFiles[0].path;
      const lookup = await dependencyService.lookupFileDependencies(
        investigation.repositoryId,
        primary
      );
      depsSummary = [
        ...lookup.dependencies.map((d) => `imports:${d.path}`),
        ...lookup.dependents.map((d) => `importedBy:${d.path}`),
      ];
    } catch {
      depsSummary = [];
    }

    const prompt = buildFixGenerationPrompt({
      issueTitle: investigation.issue.title,
      issueDescription: investigation.issue.description,
      rootCauseSummary: investigation.rootCauseReport?.summary ?? "Pending root cause",
      rootCauseExplanation:
        investigation.rootCauseReport?.explanation ??
        investigation.analysisReport?.problemSummary ??
        "",
      primaryFile: investigation.rootCauseReport?.primaryFile || dbFiles[0].path,
      primaryFunction: investigation.rootCauseReport?.primaryFunction || "",
      howItOccurs: investigation.rootCauseReport?.howItOccurs ?? "",
      sourceFiles: dbFiles,
      dependenciesSummary: depsSummary,
    });

    const llmOutput = await analysisService.invokeStructuredLlm(prompt, aiProposedFixOutputSchema);
    const fixDraft: LlmProposedFixOutput = llmOutput
      ? {
          title: llmOutput.title,
          summary: llmOutput.summary,
          explanation: llmOutput.explanation,
          potentialRisks: llmOutput.potentialRisks ?? [],
          confidenceLevel: llmOutput.confidenceLevel,
          files: llmOutput.files.map((f) => ({
            filePath: f.filePath,
            changeType: f.changeType ?? "modified",
            summary: f.summary,
            aiExplanation: f.aiExplanation,
            proposedCode: f.proposedCode,
          })),
        }
      : this.createFallbackPatch(investigation.issue.title, dbFiles[0], investigation.rootCauseReport?.summary);

    const validatedFiles: Array<{
      filePath: string;
      changeType: "modified" | "added" | "deleted";
      summary: string;
      aiExplanation: string;
      language: string;
      additions: number;
      deletions: number;
      previousCode: string;
      proposedCode: string;
      unifiedDiff: string;
      lines: unknown;
    }> = [];

    for (const fileDraft of fixDraft.files) {
      const original = fileContentMap.get(fileDraft.filePath);
      const previousCode = original?.content ?? "";
      const validation = validateProposedPatch({
        filePath: fileDraft.filePath,
        changeType: fileDraft.changeType,
        previousCode,
        proposedCode: fileDraft.proposedCode,
        existingRepoPaths: existingPathSet,
      });

      if (!validation.valid) {
        throw new BadRequestError(
          `Generated patch failed validation: ${validation.errors.join("; ")}`
        );
      }

      const diff = diffService.buildFileDiff(
        validation.normalizedPath,
        previousCode,
        fileDraft.proposedCode
      );

      validatedFiles.push({
        filePath: validation.normalizedPath,
        changeType: fileDraft.changeType,
        summary: fileDraft.summary,
        aiExplanation: fileDraft.aiExplanation,
        language: original?.language ?? "TypeScript",
        additions: diff.additions,
        deletions: diff.deletions,
        previousCode,
        proposedCode: fileDraft.proposedCode,
        unifiedDiff: diff.unifiedDiff,
        lines: diff.lines,
      });
    }

    const created = await prisma.proposedFix.create({
      data: {
        investigationId: investigation.id,
        issueId: investigation.issueId,
        repositoryId: investigation.repositoryId,
        version,
        title: fixDraft.title,
        summary: fixDraft.summary,
        rootCauseSummary: investigation.rootCauseReport?.summary ?? "",
        explanation: fixDraft.explanation,
        potentialRisks: fixDraft.potentialRisks,
        confidenceLevel: Math.round(fixDraft.confidenceLevel),
        status: "proposed",
        progress: 100,
        approvalStatus: "pending",
        appliedByBackend: false,
        files: {
          create: validatedFiles.map((f) => ({
            ...f,
            lines: f.lines as object[],
          })),
        },
      },
      include: { files: true },
    });

    return mapDbFixToDto(created);
  }

  public async generateFixForIssue(
    issueId: string,
    repositoryId?: string
  ): Promise<ProposedFix> {
    const latestInvestigation = await prisma.bugInvestigation.findFirst({
      where: {
        issueId,
        ...(repositoryId ? { repositoryId } : {}),
        status: "completed",
      },
      orderBy: { completedAt: "desc" },
    });

    if (!latestInvestigation) {
      throw new BadRequestError(
        `No completed bug investigation found for issue "${issueId}". Run bug investigation first.`
      );
    }

    const existingCount = await prisma.proposedFix.count({
      where: { investigationId: latestInvestigation.id },
    });

    return this.generateFixForInvestigation(latestInvestigation.id, existingCount + 1);
  }

  public async regenerateFix(fixId: string): Promise<ProposedFix> {
    const existing = await prisma.proposedFix.findUnique({ where: { id: fixId } });
    if (!existing) {
      throw new NotFoundError(`Proposed fix "${fixId}" not found`);
    }

    const count = await prisma.proposedFix.count({
      where: { investigationId: existing.investigationId },
    });

    return this.generateFixForInvestigation(existing.investigationId, count + 1);
  }

  private createFallbackPatch(
    issueTitle: string,
    targetFile: { path: string; language: string; content: string },
    rootCauseSummary?: string
  ): LlmProposedFixOutput {
    const note = `// TODO(RepoMate Fix Proposal): Address "${issueTitle}"${rootCauseSummary ? ` - ${rootCauseSummary}` : ""}`;
    const proposedCode = `${note}\n${targetFile.content}`;

    return {
      title: `Proposed fix for ${issueTitle}`,
      summary: `Targeted fix proposal on ${targetFile.path} (configure GEMINI_API_KEY or OPENAI_API_KEY for full AI code synthesis).`,
      explanation:
        rootCauseSummary ||
        `Generated a safe, non-destructive proposal targeting ${targetFile.path} based on Module 2 investigation context.`,
      potentialRisks: ["Review proposed guard logic before approving for sandbox test execution."],
      confidenceLevel: 45,
      files: [
        {
          filePath: targetFile.path,
          changeType: "modified",
          summary: `Targeted proposal in ${targetFile.path}`,
          aiExplanation: `Anchors proposed remediation to ${targetFile.path} from the investigation report.`,
          proposedCode,
        },
      ],
    };
  }
}

export const fixService = new FixService();
