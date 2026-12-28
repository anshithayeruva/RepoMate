import { API_BASE_URL, apiRequest } from "./api";
import type { OrchestratorStatus, Workflow } from "@/types";

export async function getOrchestratorStatus(): Promise<OrchestratorStatus> {
  return apiRequest<OrchestratorStatus>("/agents/orchestrator/status");
}

export async function getActiveWorkflow(): Promise<Workflow | null> {
  return apiRequest<Workflow | null>("/agents/orchestrator/active-workflow");
}

export function subscribeToOrchestratorUpdates(
  onUpdate: (workflow: Workflow) => void,
  onError?: (err: Event) => void
): () => void {
  if (typeof window === "undefined" || !API_BASE_URL) {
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
