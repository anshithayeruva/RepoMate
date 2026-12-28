import type { Agent, AgentActivity, AgentExecution } from "@repomate/shared";
import { agentHistoryService } from "./services/agent-history.service";
import { agentRegistryService } from "./services/agent-registry.service";

export class AgentsService {
  public async listAgents(): Promise<Agent[]> {
    return agentRegistryService.listAgents();
  }

  public async getAgentById(agentId: string): Promise<Agent> {
    return agentRegistryService.getAgentById(agentId);
  }

  public async toggleAgent(agentId: string, isEnabled: boolean): Promise<Agent> {
    return agentRegistryService.setAgentEnabled(agentId, isEnabled);
  }

  public async getAgentExecutions(agentId: string): Promise<AgentExecution[]> {
    await agentRegistryService.getAgentById(agentId);
    return agentHistoryService.listExecutions(agentId);
  }

  public async listActivities(agentId?: string): Promise<AgentActivity[]> {
    return agentHistoryService.listActivities(agentId);
  }
}

export const agentsService = new AgentsService();
