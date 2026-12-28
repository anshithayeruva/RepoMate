import { prisma } from "@repomate/database";
import type {
  DiffLine,
  FixApproval,
  FixDiffResponse,
  FixFileChange,
} from "@repomate/shared";
import { NotFoundError } from "../../../utils/errors";
import { logger } from "../../../utils/logger";

export class ChangesService {
  public async getFixDiff(fixId: string): Promise<FixDiffResponse> {
    const fix = await prisma.proposedFix.findUnique({
      where: { id: fixId },
      include: { files: true },
    });

    if (!fix) {
      throw new NotFoundError(`Proposed fix "${fixId}" not found`);
    }

    let totalAdditions = 0;
    let totalDeletions = 0;

    const files = fix.files.map((f) => {
      totalAdditions += f.additions;
      totalDeletions += f.deletions;
      return {
        fileId: f.id,
        filePath: f.filePath,
        status: f.changeType as "modified" | "added" | "deleted",
        additions: f.additions,
        deletions: f.deletions,
        originalContent: f.previousCode,
        proposedContent: f.proposedCode,
        unifiedDiff: f.unifiedDiff,
        lines: Array.isArray(f.lines) ? (f.lines as unknown as DiffLine[]) : [],
      };
    });

    return {
      fixId: fix.id,
      files,
      statistics: {
        totalFiles: files.length,
        additions: totalAdditions,
        deletions: totalDeletions,
      },
    };
  }

  public async getFixFiles(fixId: string): Promise<FixFileChange[]> {
    const fix = await prisma.proposedFix.findUnique({
      where: { id: fixId },
      include: { files: true },
    });

    if (!fix) {
      throw new NotFoundError(`Proposed fix "${fixId}" not found`);
    }

    return fix.files.map((f) => ({
      id: f.id,
      filePath: f.filePath,
      changeType: f.changeType as FixFileChange["changeType"],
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
    }));
  }

  public async getFixFileById(fixId: string, fileId: string): Promise<FixFileChange> {
    const file = await prisma.fixFileChange.findFirst({
      where: { id: fileId, fixId },
    });

    if (!file) {
      throw new NotFoundError(`File change "${fileId}" not found for fix "${fixId}"`);
    }

    return {
      id: file.id,
      filePath: file.filePath,
      changeType: file.changeType as FixFileChange["changeType"],
      summary: file.summary,
      aiExplanation: file.aiExplanation,
      diff: {
        filePath: file.filePath,
        language: file.language,
        additions: file.additions,
        deletions: file.deletions,
        previousCode: file.previousCode,
        proposedCode: file.proposedCode,
        unifiedDiff: file.unifiedDiff,
        lines: Array.isArray(file.lines) ? (file.lines as unknown as DiffLine[]) : [],
      },
    };
  }

  public async submitApproval(
    fixId: string,
    decision: "approved" | "rejected",
    comment?: string,
    reviewedBy = "developer"
  ): Promise<FixApproval> {
    const fix = await prisma.proposedFix.findUnique({ where: { id: fixId } });
    if (!fix) {
      throw new NotFoundError(`Proposed fix "${fixId}" not found`);
    }

    const reviewedAt = new Date();

    await prisma.$transaction([
      prisma.proposedFix.update({
        where: { id: fixId },
        data: {
          approvalStatus: decision,
          status: decision,
          reviewedBy,
          reviewedAt,
          reviewComment: comment ?? null,
        },
      }),
      prisma.fixReview.create({
        data: {
          fixId,
          decision,
          reviewedBy,
          comment: comment ?? null,
        },
      }),
    ]);

    logger.info("Fix review audit recorded", { fixId, decision, reviewedBy });

    return {
      status: decision,
      reviewedBy,
      reviewedAt: reviewedAt.toISOString(),
      comment,
      appliedByBackend: fix.appliedByBackend,
    };
  }
}

export const changesService = new ChangesService();
