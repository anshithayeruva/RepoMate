import { prisma } from "@repomate/database";
import type { OrchestratorHealth, OrchestratorStatus } from "@repomate/shared";

export class WorkflowMonitorService {
  public async getOrchestratorStatus(): Promise<OrchestratorStatus> {
    const [totalWorkflows, activeWorkflows, completedWorkflows, failedWorkflows, active] =
      await Promise.all([
        prisma.workflow.count(),
        prisma.workflow.count({ where: { status: { in: ["pending", "running", "waiting"] } } }),
        prisma.workflow.count({ where: { status: "completed" } }),
        prisma.workflow.count({ where: { status: "failed" } }),
        prisma.workflow.findFirst({
          where: { status: { in: ["running", "waiting"] } },
          orderBy: { startedAt: "desc" },
          select: { id: true },
        }),
      ]);

    const status: OrchestratorHealth = activeWorkflows > 0 ? "busy" : "online";

    return {
      status,
      totalWorkflows,
      activeWorkflows,
      completedWorkflows,
      failedWorkflows,
      activeWorkflowId: active?.id,
      updatedAt: new Date().toISOString(),
    };
  }
}

export const workflowMonitorService = new WorkflowMonitorService();
