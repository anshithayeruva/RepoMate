import { API_BASE_URL, ApiClientError, apiRequest } from "./api";
import type { Workflow } from "@/types";

export async function listWorkflows(params?: {
  status?: string;
  search?: string;
}): Promise<Workflow[]> {
  return apiRequest<Workflow[]>("/agents/workflows", {
    query: {
      status: params?.status,
      search: params?.search,
    },
  });
}

export async function getWorkflowById(workflowId: string): Promise<Workflow | null> {
  try {
    return await apiRequest<Workflow>(
      `/agents/workflows/${encodeURIComponent(workflowId)}`
    );
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export function subscribeToWorkflowUpdates(
  workflowId: string,
  onUpdate: (workflow: Workflow) => void,
  onError?: (err: Event) => void
): () => void {
  if (typeof window === "undefined" || !API_BASE_URL) {
    return () => {};
  }

  const url = `${API_BASE_URL}/agents/workflows/${encodeURIComponent(workflowId)}/stream`;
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
