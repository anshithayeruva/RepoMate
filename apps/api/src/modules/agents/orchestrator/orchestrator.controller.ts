import type { Request, Response } from "express";
import { createWorkflowBodySchema, listWorkflowsQuerySchema } from "@repomate/shared";
import { agentRegistryService } from "../services/agent-registry.service";
import { workflowEventService } from "../services/workflow-event.service";
import { orchestratorService } from "./orchestrator.service";

export class OrchestratorController {
  public async getStatus(_req: Request, res: Response): Promise<void> {
    const status = await orchestratorService.getStatus();
    res.json(status);
  }

  public async getOverview(_req: Request, res: Response): Promise<void> {
    const overview = await orchestratorService.getOverview();
    res.json(overview);
  }

  public async getActiveWorkflow(_req: Request, res: Response): Promise<void> {
    const wf = await orchestratorService.getActiveWorkflow();
    res.json(wf);
  }

  public async createWorkflow(req: Request, res: Response): Promise<void> {
    const body = createWorkflowBodySchema.parse(req.body);
    const workflow = await orchestratorService.startWorkflow(body);
    res.status(202).json(workflow);
  }

  public async listWorkflows(req: Request, res: Response): Promise<void> {
    const query = listWorkflowsQuerySchema.parse(req.query);
    const workflows = await orchestratorService.listWorkflows(query);
    res.json(workflows);
  }

  public async getWorkflow(req: Request, res: Response): Promise<void> {
    const workflowId = String(req.params.workflowId);
    const workflow = await orchestratorService.getWorkflowById(workflowId);
    res.json(workflow);
  }

  public async getWorkflowProgress(req: Request, res: Response): Promise<void> {
    const workflowId = String(req.params.workflowId);
    const workflow = await orchestratorService.getWorkflowById(workflowId);
    res.json({
      workflowId: workflow.id,
      status: workflow.status,
      currentStage: workflow.currentStage,
      progress: workflow.progress,
      startedAt: workflow.startedAt,
      completedAt: workflow.completedAt,
    });
  }

  public async getWorkflowStages(req: Request, res: Response): Promise<void> {
    const workflowId = String(req.params.workflowId);
    const workflow = await orchestratorService.getWorkflowById(workflowId);
    res.json(workflow.stages);
  }

  public async getWorkflowAgents(req: Request, res: Response): Promise<void> {
    const workflowId = String(req.params.workflowId);
    const workflow = await orchestratorService.getWorkflowById(workflowId);
    const allAgents = await agentRegistryService.listAgents();
    const assignedSet = new Set(workflow.assignedAgentIds);
    res.json(allAgents.filter((a) => assignedSet.has(a.id)));
  }

  public async getWorkflowLogs(req: Request, res: Response): Promise<void> {
    const workflowId = String(req.params.workflowId);
    const workflow = await orchestratorService.getWorkflowById(workflowId);
    res.json(workflow.logs);
  }

  public async getWorkflowResult(req: Request, res: Response): Promise<void> {
    const workflowId = String(req.params.workflowId);
    const workflow = await orchestratorService.getWorkflowById(workflowId);
    res.json(workflow.result ?? { finalStatus: workflow.status, summary: "Workflow in progress." });
  }

  public async cancelWorkflow(req: Request, res: Response): Promise<void> {
    const workflowId = String(req.params.workflowId);
    const workflow = await orchestratorService.cancelWorkflow(workflowId);
    res.json(workflow);
  }

  public async streamWorkflow(req: Request, res: Response): Promise<void> {
    const workflowId = req.params.workflowId ? String(req.params.workflowId) : undefined;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendSnapshot = (payload: unknown): void => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    if (workflowId) {
      try {
        const current = await orchestratorService.getWorkflowById(workflowId);
        sendSnapshot(current);
        if (["completed", "failed", "cancelled"].includes(current.status)) {
          res.end();
          return;
        }
      } catch {
        // ignore if workflow not found
      }
    } else {
      const active = await orchestratorService.getActiveWorkflow();
      if (active) sendSnapshot(active);
    }

    const heartbeat = setInterval(() => {
      res.write(": heartbeat\n\n");
    }, 15000);

    const unsubscribe = workflowId
      ? workflowEventService.subscribeToWorkflow(workflowId, (wf) => {
          sendSnapshot(wf);
          if (["completed", "failed", "cancelled"].includes(wf.status)) {
            clearInterval(heartbeat);
            unsubscribe();
            res.end();
          }
        })
      : workflowEventService.subscribeToAllWorkflows((wf) => {
          sendSnapshot(wf);
        });

    req.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
      res.end();
    });
  }
}

export const orchestratorController = new OrchestratorController();
