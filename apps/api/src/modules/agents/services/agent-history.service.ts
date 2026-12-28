import { prisma } from "@repomate/database";
import type { AgentActivity, AgentExecution, AgentStatus } from "@repomate/shared";

export class AgentHistoryService {
  public async listExecutions(agentId: string): Promise<AgentExecution[]> {
    const rows = await prisma.agentExecution.findMany({
      where: { agentId },
      orderBy: { startedAt: "desc" },
      take: 30,
    });

    return rows.map((r) => ({
      id: r.id,
      agentId: r.agentId,
      workflowId: r.workflowId,
      stageId: r.stageId,
      taskDescription: r.taskDescription,
      assignedStage: r.assignedStage,
      status: r.status as AgentStatus,
      progress: r.progress,
      startedAt: r.startedAt.toISOString(),
      completedAt: r.completedAt ? r.completedAt.toISOString() : undefined,
      durationMs: r.duration ?? undefined,
      inputSummary: (r.input as Record<string, unknown>) ?? undefined,
      outputSummary: (r.output as Record<string, unknown>) ?? undefined,
      errorDetails: (r.errorDetails as AgentExecution["errorDetails"]) ?? undefined,
    }));
  }

  public async listActivities(agentId?: string): Promise<AgentActivity[]> {
    const rows = await prisma.agentActivity.findMany({
      where: agentId ? { agentId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return rows.map((r) => ({
      id: r.id,
      agentId: r.agentId,
      agentName: r.agentName,
      activityType: r.activityType,
      message: r.message,
      workflowId: r.workflowId ?? undefined,
      status: r.status as AgentStatus,
      metadata: (r.metadata as Record<string, unknown>) ?? undefined,
      timestamp: r.createdAt.toISOString(),
    }));
  }

  public async recordActivity(params: {
    agentId: string;
    agentName: string;
    workflowId?: string;
    activityType: string;
    status: AgentStatus;
    message: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await prisma.agentActivity.create({
      data: {
        agentId: params.agentId,
        agentName: params.agentName,
        workflowId: params.workflowId ?? null,
        activityType: params.activityType,
        status: params.status,
        message: params.message,
        metadata: (params.metadata as object) ?? undefined,
      },
    });
  }
}

export const agentHistoryService = new AgentHistoryService();
