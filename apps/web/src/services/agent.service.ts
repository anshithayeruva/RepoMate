import { apiRequest, isMockMode } from "./api";
import {
  MOCK_ACTIVITIES,
  MOCK_AGENTS,
  MOCK_AGENT_EXECUTIONS,
} from "./agents.mock";
import type { Agent, AgentActivity, AgentExecution } from "@/types";

export async function listAgents(): Promise<Agent[]> {
  if (isMockMode()) {
    return MOCK_AGENTS;
  }

  try {
    return await apiRequest<Agent[]>("/agents");
  } catch {
    return MOCK_AGENTS;
  }
}

export async function getAgentById(agentId: string): Promise<Agent | null> {
  if (isMockMode()) {
    return MOCK_AGENTS.find((a) => a.id === agentId) ?? null;
  }

  try {
    return await apiRequest<Agent>(`/agents/${encodeURIComponent(agentId)}`);
  } catch {
    return MOCK_AGENTS.find((a) => a.id === agentId) ?? null;
  }
}

export async function listAgentExecutions(agentId: string): Promise<AgentExecution[]> {
  if (isMockMode()) {
    return MOCK_AGENT_EXECUTIONS.filter((e) => e.agentId === agentId);
  }

  try {
    return await apiRequest<AgentExecution[]>(
      `/agents/${encodeURIComponent(agentId)}/executions`
    );
  } catch {
    return MOCK_AGENT_EXECUTIONS.filter((e) => e.agentId === agentId);
  }
}

export async function listAgentActivities(agentId?: string): Promise<AgentActivity[]> {
  if (isMockMode()) {
    return agentId
      ? MOCK_ACTIVITIES.filter((a) => a.agentId === agentId)
      : MOCK_ACTIVITIES;
  }

  try {
    return await apiRequest<AgentActivity[]>("/agents/activities", {
      query: { agentId },
    });
  } catch {
    return agentId
      ? MOCK_ACTIVITIES.filter((a) => a.agentId === agentId)
      : MOCK_ACTIVITIES;
  }
}
