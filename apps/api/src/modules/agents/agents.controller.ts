import type { Request, Response } from "express";
import { toggleAgentBodySchema } from "@repomate/shared";
import { agentsService } from "./agents.service";

export class AgentsController {
  public async listAgents(_req: Request, res: Response): Promise<void> {
    const agents = await agentsService.listAgents();
    res.json(agents);
  }

  public async getAgent(req: Request, res: Response): Promise<void> {
    const agentId = String(req.params.agentId);
    const agent = await agentsService.getAgentById(agentId);
    res.json(agent);
  }

  public async getAgentStatus(req: Request, res: Response): Promise<void> {
    const agentId = String(req.params.agentId);
    const agent = await agentsService.getAgentById(agentId);
    res.json({
      agentId: agent.id,
      status: agent.status,
      isEnabled: agent.isEnabled,
      currentTask: agent.currentTask,
      currentWorkflowId: agent.currentWorkflowId,
      assignedStage: agent.assignedStage,
    });
  }

  public async toggleAgent(req: Request, res: Response): Promise<void> {
    const agentId = String(req.params.agentId);
    const { isEnabled } = toggleAgentBodySchema.parse(req.body);
    const updated = await agentsService.toggleAgent(agentId, isEnabled);
    res.json(updated);
  }

  public async getAgentExecutions(req: Request, res: Response): Promise<void> {
    const agentId = String(req.params.agentId);
    const executions = await agentsService.getAgentExecutions(agentId);
    res.json(executions);
  }

  public async getAgentActivities(req: Request, res: Response): Promise<void> {
    const agentId = req.params.agentId
      ? String(req.params.agentId)
      : typeof req.query.agentId === "string"
        ? req.query.agentId
        : undefined;
    const activities = await agentsService.listActivities(agentId);
    res.json(activities);
  }
}

export const agentsController = new AgentsController();
