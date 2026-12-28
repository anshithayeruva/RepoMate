import { prisma } from "@repomate/database";
import { sanitizeAgentError } from "../utils/agent-error-handler";
import { agentHistoryService } from "./agent-history.service";
import { agentRegistryService } from "./agent-registry.service";

export class AgentExecutionService {
  public async runTrackedAgent<TInput extends Record<string, unknown>, TOutput extends Record<string, unknown>>(params: {
    agentId: string;
    agentName: string;
    workflowId: string;
    stageId: string;
    stageName: string;
    taskDescription: string;
    input: TInput;
    executor: () => Promise<TOutput>;
  }): Promise<TOutput> {
    const startedAt = new Date();
    const startMs = Date.now();

    const agent = await agentRegistryService.getAgentById(params.agentId);
    if (!agent.isEnabled) {
      throw new Error(`Agent "${params.agentName}" is disabled.`);
    }

    await agentRegistryService.updateAgentStatus({
      agentId: params.agentId,
      status: "working",
      currentTask: params.taskDescription,
      currentWorkflowId: params.workflowId,
      assignedStage: params.stageName,
    });

    const execRow = await prisma.agentExecution.create({
      data: {
        agentId: params.agentId,
        workflowId: params.workflowId,
        stageId: params.stageId,
        taskDescription: params.taskDescription,
        assignedStage: params.stageName,
        status: "working",
        progress: 15,
        input: params.input as object,
        startedAt,
      },
    });

    await agentHistoryService.recordActivity({
      agentId: params.agentId,
      agentName: params.agentName,
      workflowId: params.workflowId,
      activityType: "stage_started",
      status: "working",
      message: `Started "${params.stageName}": ${params.taskDescription}`,
    });

    try {
      const output = await params.executor();
      const durationMs = Date.now() - startMs;
      const completedAt = new Date();

      await prisma.agentExecution.update({
        where: { id: execRow.id },
        data: {
          status: "completed",
          progress: 100,
          output: output as object,
          completedAt,
          duration: durationMs,
        },
      });

      await agentRegistryService.updateAgentStatus({
        agentId: params.agentId,
        status: "idle",
        currentTask: null,
        currentWorkflowId: null,
        assignedStage: null,
        durationMs,
        incrementCompleted: true,
      });

      await agentHistoryService.recordActivity({
        agentId: params.agentId,
        agentName: params.agentName,
        workflowId: params.workflowId,
        activityType: "stage_completed",
        status: "completed",
        message: `Completed "${params.stageName}" in ${durationMs}ms.`,
      });

      return output;
    } catch (err) {
      const safeErr = sanitizeAgentError(err);
      const durationMs = Date.now() - startMs;
      const completedAt = new Date();

      await prisma.agentExecution.update({
        where: { id: execRow.id },
        data: {
          status: "failed",
          error: safeErr,
          errorDetails: {
            message: safeErr,
            failedStage: params.stageName,
            timestamp: completedAt.toISOString(),
          },
          completedAt,
          duration: durationMs,
        },
      });

      await agentRegistryService.updateAgentStatus({
        agentId: params.agentId,
        status: "failed",
        currentTask: null,
        currentWorkflowId: null,
        assignedStage: null,
        durationMs,
        incrementFailed: true,
      });

      await agentHistoryService.recordActivity({
        agentId: params.agentId,
        agentName: params.agentName,
        workflowId: params.workflowId,
        activityType: "stage_failed",
        status: "failed",
        message: `Failed "${params.stageName}": ${safeErr}`,
      });

      throw new Error(safeErr);
    }
  }
}

export const agentExecutionService = new AgentExecutionService();
