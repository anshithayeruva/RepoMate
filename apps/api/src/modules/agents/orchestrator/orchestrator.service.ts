import { prisma } from "@repomate/database";
import type {
  Workflow,
  WorkflowLog,
  WorkflowResult,
  WorkflowStage,
  WorkflowStageStatus,
  WorkflowStatus,
} from "@repomate/shared";
import { ConflictError, NotFoundError } from "../../../utils/errors";
import { logger } from "../../../utils/logger";
import { agentContextService } from "../services/agent-context.service";
import { agentRegistryService } from "../services/agent-registry.service";
import { workflowEventService } from "../services/workflow-event.service";
import { workflowMonitorService } from "../services/workflow-monitor.service";
import { sanitizeAgentError } from "../utils/agent-error-handler";
import { buildOrchestratorGraph } from "./orchestrator.graph";
import { WORKFLOW_STAGE_DEFINITIONS } from "./orchestrator.state";

function mapDbWorkflowToDto(row: {
  id: string;
  repositoryId: string;
  repositoryName: string;
  investigationId: string;
  status: string;
  currentStage: string;
  progress: number;
  assignedAgentIds: unknown;
  logs: unknown;
  result: unknown;
  durationMs: number | null;
  startedAt: Date;
  completedAt: Date | null;
  stages: Array<{
    id: string;
    sequence: number;
    stageName: string;
    status: string;
    assignedAgentId: string;
    assignedAgentName: string;
    startedAt: Date | null;
    completedAt: Date | null;
    durationMs: number | null;
    inputSummary: string | null;
    outputSummary: string | null;
    error: string | null;
  }>;
}): Workflow {
  const stages: WorkflowStage[] = row.stages.map((s) => ({
    id: s.id,
    order: s.sequence,
    name: s.stageName,
    status: s.status as WorkflowStageStatus,
    assignedAgentId: s.assignedAgentId,
    assignedAgentName: s.assignedAgentName,
    startedAt: s.startedAt ? s.startedAt.toISOString() : undefined,
    completedAt: s.completedAt ? s.completedAt.toISOString() : undefined,
    durationMs: s.durationMs ?? undefined,
    inputSummary: s.inputSummary ?? undefined,
    outputSummary: s.outputSummary ?? undefined,
    errorMessage: s.error ?? undefined,
  }));

  return {
    id: row.id,
    repositoryId: row.repositoryId,
    repositoryName: row.repositoryName,
    investigationRef: row.investigationId,
    status: row.status as WorkflowStatus,
    currentStage: row.currentStage,
    progress: row.progress,
    assignedAgentIds: Array.isArray(row.assignedAgentIds)
      ? (row.assignedAgentIds as string[])
      : [],
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : undefined,
    durationMs: row.durationMs ?? undefined,
    stages,
    logs: Array.isArray(row.logs) ? (row.logs as unknown as WorkflowLog[]) : [],
    result: (row.result as WorkflowResult | null) ?? undefined,
  };
}

export class OrchestratorService {
  private readonly activeWorkflows = new Set<string>();
  private readonly cancelledWorkflows = new Set<string>();

  public async getStatus() {
    return workflowMonitorService.getOrchestratorStatus();
  }

  public async getOverview() {
    const [status, recentWorkflows, agents] = await Promise.all([
      this.getStatus(),
      this.listWorkflows({ page: 1, limit: 10 }),
      agentRegistryService.listAgents(),
    ]);

    return {
      ...status,
      registeredAgentsCount: agents.length,
      recentWorkflows,
    };
  }

  public async getActiveWorkflow(): Promise<Workflow | null> {
    const row = await prisma.workflow.findFirst({
      where: { status: { in: ["running", "waiting", "pending"] } },
      include: { stages: { orderBy: { sequence: "asc" } } },
      orderBy: { startedAt: "desc" },
    });

    if (row) {
      return mapDbWorkflowToDto(row);
    }

    const latest = await prisma.workflow.findFirst({
      include: { stages: { orderBy: { sequence: "asc" } } },
      orderBy: { startedAt: "desc" },
    });

    return latest ? mapDbWorkflowToDto(latest) : null;
  }

  public async listWorkflows(filter: {
    repositoryId?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<Workflow[]> {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 25;
    const where: Record<string, unknown> = {};
    if (filter.repositoryId) where.repositoryId = filter.repositoryId;
    if (filter.status && filter.status !== "all") where.status = filter.status;

    const rows = await prisma.workflow.findMany({
      where,
      include: { stages: { orderBy: { sequence: "asc" } } },
      orderBy: { startedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return rows.map(mapDbWorkflowToDto);
  }

  public async getWorkflowById(workflowId: string): Promise<Workflow> {
    const row = await prisma.workflow.findUnique({
      where: { id: workflowId },
      include: { stages: { orderBy: { sequence: "asc" } } },
    });

    if (!row) {
      throw new NotFoundError(`Workflow "${workflowId}" not found`);
    }

    return mapDbWorkflowToDto(row);
  }

  public async startWorkflow(params: {
    repositoryId: string;
    investigationId: string;
    issueId?: string;
  }): Promise<Workflow> {
    await agentRegistryService.ensureAgentsRegistered();
    const context = await agentContextService.validateWorkflowContext(params);

    const existingActive = await prisma.workflow.findFirst({
      where: {
        investigationId: context.investigation.id,
        status: { in: ["pending", "running"] },
      },
    });

    if (existingActive || this.activeWorkflows.has(context.investigation.id)) {
      throw new ConflictError(
        `An active workflow is already running for investigation "${context.investigation.id}".`
      );
    }

    const assignedAgentIds = WORKFLOW_STAGE_DEFINITIONS.map((s) => s.agentId);

    const created = await prisma.workflow.create({
      data: {
        repositoryId: context.repository.id,
        repositoryName: context.repository.fullName,
        investigationId: context.investigation.id,
        issueId: context.issue.id,
        status: "pending",
        currentStage: WORKFLOW_STAGE_DEFINITIONS[0].name,
        progress: 0,
        assignedAgentIds,
        logs: [],
        stages: {
          create: WORKFLOW_STAGE_DEFINITIONS.map((s) => ({
            stageName: s.name,
            status: "pending",
            sequence: s.sequence,
            assignedAgentId: s.agentId,
            assignedAgentName: s.agentName,
          })),
        },
      },
      include: { stages: { orderBy: { sequence: "asc" } } },
    });

    const dto = mapDbWorkflowToDto(created);
    workflowEventService.emitWorkflowUpdate(dto);

    this.activeWorkflows.add(context.investigation.id);

    const compiled = buildOrchestratorGraph({
      isCancelled: (id) => this.cancelledWorkflows.has(id),
      emitWorkflow: async (id) => {
        try {
          const latest = await this.getWorkflowById(id);
          workflowEventService.emitWorkflowUpdate(latest);
        } catch {
          // ignore
        }
      },
    });

    void compiled
      .invoke({
        workflowId: created.id,
        repositoryId: context.repository.id,
        investigationId: context.investigation.id,
        issueId: context.issue.id,
        repositoryContext: null,
        issueContext: null,
        codeAnalysis: null,
        rootCause: null,
        affectedModules: null,
        proposedFix: null,
        generatedTests: [],
        testExecution: null,
        verificationResult: null,
        currentStage: WORKFLOW_STAGE_DEFINITIONS[0].name,
        completedStages: [],
        failedStages: [],
        assignedAgents: assignedAgentIds,
        executionStatus: "running",
        logs: [],
        errors: [],
        finalResult: null,
      })
      .catch(async (err) => {
        const safeErr = sanitizeAgentError(err);
        logger.error("LangGraph orchestrator workflow failed", {
          workflowId: created.id,
          error: safeErr,
        });
        await prisma.workflow.update({
          where: { id: created.id },
          data: {
            status: "failed",
            errorMessage: safeErr,
            completedAt: new Date(),
          },
        });
        const latest = await this.getWorkflowById(created.id);
        workflowEventService.emitWorkflowUpdate(latest);
      })
      .finally(() => {
        this.activeWorkflows.delete(context.investigation.id);
        this.cancelledWorkflows.delete(created.id);
      });

    return dto;
  }

  public async cancelWorkflow(workflowId: string): Promise<Workflow> {
    const wf = await prisma.workflow.findUnique({ where: { id: workflowId } });
    if (!wf) {
      throw new NotFoundError(`Workflow "${workflowId}" not found`);
    }

    this.cancelledWorkflows.add(workflowId);

    if (wf.status === "pending" || wf.status === "waiting") {
      await prisma.workflow.update({
        where: { id: workflowId },
        data: { status: "cancelled", completedAt: new Date() },
      });
      await prisma.workflowStage.updateMany({
        where: { workflowId, status: { in: ["pending", "waiting"] } },
        data: { status: "cancelled" },
      });
    }

    const updated = await this.getWorkflowById(workflowId);
    workflowEventService.emitWorkflowUpdate(updated);
    return updated;
  }
}

export const orchestratorService = new OrchestratorService();
