import { API_BASE_URL, apiRequest, isMockMode } from "./api";
import { MOCK_ORCHESTRATOR_STATUS, MOCK_WORKFLOWS } from "./agents.mock";
import type { OrchestratorStatus, Workflow } from "@/types";

export async function getOrchestratorStatus(): Promise<OrchestratorStatus> {
  if (isMockMode()) {
    return MOCK_ORCHESTRATOR_STATUS;
  }

  try {
    return await apiRequest<OrchestratorStatus>("/agents/orchestrator/status");
  } catch {
    return MOCK_ORCHESTRATOR_STATUS;
  }
}

export async function getActiveWorkflow(): Promise<Workflow | null> {
  if (isMockMode()) {
    return MOCK_WORKFLOWS.find((w) => w.status === "running") ?? null;
  }

  try {
    return await apiRequest<Workflow | null>("/agents/orchestrator/active-workflow");
  } catch {
    return MOCK_WORKFLOWS.find((w) => w.status === "running") ?? null;
  }
}

export function subscribeToOrchestratorUpdates(
  onUpdate: (workflow: Workflow) => void,
  onError?: (err: Event) => void
): () => void {
  if (typeof window === "undefined" || isMockMode() || !API_BASE_URL) {
    return () => {};
  }

  const url = `${API_BASE_URL}/agents/orchestrator/stream`;
  const source = new EventSource(url);

  source.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data) as Workflow;
      onUpdate(data);
    } catch {
      // ignore malformed SSE payloads
    }
  };

  source.onerror = (err) => {
    onError?.(err);
    source.close();
  };

  return () => source.close();
}
