import { EventEmitter } from "events";
import { prisma } from "@repomate/database";
import type { IssueInvestigation } from "@repomate/shared";
import { ConflictError, NotFoundError } from "../../utils/errors";
import { logger } from "../../utils/logger";
import { buildInvestigationGraph } from "./orchestrator/investigation.graph";
import { INVESTIGATION_STAGE_DEFINITIONS } from "./orchestrator/investigation.state";
import { sanitizeInvestigationError } from "./utils/error-handler";
import { mapDbInvestigationToDto } from "./utils/investigation-mapper";

export class BugInvestigationService {
  private readonly emitter = new EventEmitter();
  private readonly activeRuns = new Set<string>();

  constructor() {
    this.emitter.setMaxListeners(100);
  }

  public subscribe(
    investigationOrIssueId: string,
    listener: (payload: IssueInvestigation) => void
  ): () => void {
    const channel = `investigation:${investigationOrIssueId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  private async emitProgress(investigationId: string): Promise<void> {
    try {
      const dto = await this.getInvestigationById(investigationId);
      this.emitter.emit(`investigation:${investigationId}`, dto);
      this.emitter.emit(`investigation:${dto.issueId}`, dto);
    } catch {
      // ignore emit errors
    }
  }

  public async startInvestigation(
    issueId: string,
    repositoryId?: string
  ): Promise<IssueInvestigation> {
    const issue = await prisma.gitHubIssue.findUnique({
      where: { id: issueId },
    });

    if (!issue) {
      throw new NotFoundError(`Issue "${issueId}" not found`);
    }

    if (repositoryId && issue.repositoryId !== repositoryId) {
      const repo = await prisma.repository.findFirst({
        where: { OR: [{ id: repositoryId }, { slug: repositoryId }] },
      });
      if (!repo || repo.id !== issue.repositoryId) {
        throw new NotFoundError(`Issue "${issueId}" does not belong to repository "${repositoryId}"`);
      }
    }

    if (this.activeRuns.has(issue.id)) {
      throw new ConflictError(`Investigation for issue "${issue.id}" is already running.`);
    }

    const investigation = await prisma.bugInvestigation.create({
      data: {
        repositoryId: issue.repositoryId,
        issueId: issue.id,
        status: "pending",
        progress: 0,
        currentStage: "issue_retrieval",
        timeline: [],
        stages: {
          create: INVESTIGATION_STAGE_DEFINITIONS.map((stage, idx) => ({
            stageKey: stage.id,
            name: stage.name,
            description: stage.description,
            status: "pending",
            orderIndex: idx,
          })),
        },
      },
      include: {
        stages: { orderBy: { orderIndex: "asc" } },
        analysisReport: true,
      },
    });

    await prisma.gitHubIssue.update({
      where: { id: issue.id },
      data: {
        investigationStatus: "in_progress",
        status: issue.status === "closed" ? "closed" : "in_progress",
      },
    });

    this.activeRuns.add(issue.id);

    const compiledGraph = buildInvestigationGraph((id) => this.emitProgress(id));
    void compiledGraph
      .invoke({
        investigationId: investigation.id,
        issueId: issue.id,
        repositoryId: issue.repositoryId,
        issueTitle: issue.title,
        issueDescription: issue.description,
        issueLabels: Array.isArray(issue.labels) ? (issue.labels as string[]) : [],
        issueErrorLogs: issue.errorLogs ?? undefined,
        comments: [],
        signals: null,
        context: null,
        candidateFiles: [],
        analysis: null,
        analysisEvidence: [],
        rootCause: null,
        verifiedRootCauseEvidence: [],
        evidenceStatus: "insufficient_evidence",
        affectedModules: [],
        impactGraphNodes: [],
        impactGraphEdges: [],
        timeline: [],
        failedStage: null,
        errorMessage: null,
      })
      .catch(async (err) => {
        const safeErr = sanitizeInvestigationError(err);
        logger.error("LangGraph investigation execution failed", {
          investigationId: investigation.id,
          error: safeErr,
        });
        await prisma.bugInvestigation.update({
          where: { id: investigation.id },
          data: {
            status: "failed",
            errorMessage: safeErr,
            completedAt: new Date(),
          },
        });
        await prisma.gitHubIssue.update({
          where: { id: issue.id },
          data: { investigationStatus: "failed" },
        });
        await this.emitProgress(investigation.id);
      })
      .finally(() => {
        this.activeRuns.delete(issue.id);
      });

    return mapDbInvestigationToDto(investigation);
  }

  public async getInvestigationById(investigationId: string): Promise<IssueInvestigation> {
    const row = await prisma.bugInvestigation.findUnique({
      where: { id: investigationId },
      include: {
        stages: { orderBy: { orderIndex: "asc" } },
        analysisReport: true,
      },
    });

    if (!row) {
      throw new NotFoundError(`Investigation "${investigationId}" not found`);
    }

    return mapDbInvestigationToDto(row);
  }

  public async getLatestInvestigationByIssueId(issueId: string): Promise<IssueInvestigation> {
    const row = await prisma.bugInvestigation.findFirst({
      where: { issueId },
      orderBy: { startedAt: "desc" },
      include: {
        stages: { orderBy: { orderIndex: "asc" } },
        analysisReport: true,
      },
    });

    if (!row) {
      throw new NotFoundError(`No investigation found for issue "${issueId}"`);
    }

    return mapDbInvestigationToDto(row);
  }

  public async getInvestigationOrLatestByIssue(idOrIssueId: string): Promise<IssueInvestigation> {
    const byId = await prisma.bugInvestigation.findUnique({
      where: { id: idOrIssueId },
      include: {
        stages: { orderBy: { orderIndex: "asc" } },
        analysisReport: true,
      },
    });

    if (byId) {
      return mapDbInvestigationToDto(byId);
    }

    return this.getLatestInvestigationByIssueId(idOrIssueId);
  }
}

export const bugInvestigationService = new BugInvestigationService();
