import { API_BASE_URL, apiRequest, isMockMode } from "./api";
import { MOCK_WORKFLOWS } from "./agents.mock";
import type { Workflow } from "@/types";

export async function listWorkflows(params?: {
  status?: string;
  search?: string;
}): Promise<Workflow[]> {
  if (isMockMode()) {
    return filterMockWorkflows(params);
  }

  try {
    return await apiRequest<Workflow[]>("/agents/workflows", {
      query: {
        status: params?.status,
        search: params?.search,
      },
    });
  } catch {
    return filterMockWorkflows(params);
  }
}

export async function getWorkflowById(workflowId: string): Promise<Workflow | null> {
  if (isMockMode()) {
    return MOCK_WORKFLOWS.find((w) => w.id === workflowId) ?? null;
  }

  try {
    return await apiRequest<Workflow>(
      `/agents/workflows/${encodeURIComponent(workflowId)}`
    );
  } catch {
    return MOCK_WORKFLOWS.find((w) => w.id === workflowId) ?? null;
  }
}

export function subscribeToWorkflowUpdates(
  workflowId: string,
  onUpdate: (workflow: Workflow) => void,
  onError?: (err: Event) => void
): () => void {
  if (typeof window === "undefined" || isMockMode() || !API_BASE_URL) {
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

function filterMockWorkflows(params?: { status?: string; search?: string }): Workflow[] {
  return MOCK_WORKFLOWS.filter((wf) => {
    if (params?.status && params.status !== "all" && wf.status !== params.status) {
      return false;
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      const matchId = wf.id.toLowerCase().includes(q);
      const matchRepo = wf.repositoryName.toLowerCase().includes(q);
      const matchRef = wf.investigationRef.toLowerCase().includes(q);
      if (!matchId && !matchRepo && !matchRef) return false;
    }
    return true;
  });
}
