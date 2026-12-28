import { ApiClientError, apiRequest } from "./api";
import type { Agent, AgentActivity, AgentExecution } from "@/types";

export async function listAgents(): Promise<Agent[]> {
  return apiRequest<Agent[]>("/agents");
}

export async function getAgentById(agentId: string): Promise<Agent | null> {
  try {
    return await apiRequest<Agent>(`/agents/${encodeURIComponent(agentId)}`);
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function listAgentExecutions(agentId: string): Promise<AgentExecution[]> {
  return apiRequest<AgentExecution[]>(
    `/agents/${encodeURIComponent(agentId)}/executions`
  );
}

export async function listAgentActivities(agentId?: string): Promise<AgentActivity[]> {
  return apiRequest<AgentActivity[]>("/agents/activities", {
    query: { agentId },
  });
}
