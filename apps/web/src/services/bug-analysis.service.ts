import { API_BASE_URL, apiRequest, isMockMode } from "./api";
import { MOCK_INVESTIGATIONS } from "./bug-investigation.mock";
import type { IssueInvestigation } from "@/types";

export async function getInvestigation(issueId: string): Promise<IssueInvestigation | null> {
  if (isMockMode()) {
    return MOCK_INVESTIGATIONS[issueId] ?? createDefaultInvestigation(issueId);
  }

  try {
    return await apiRequest<IssueInvestigation>(
      `/bug-investigation/analysis/${encodeURIComponent(issueId)}`
    );
  } catch {
    return MOCK_INVESTIGATIONS[issueId] ?? createDefaultInvestigation(issueId);
  }
}

export async function startInvestigation(
  issueId: string,
  repositoryId: string
): Promise<IssueInvestigation> {
  if (isMockMode()) {
    return MOCK_INVESTIGATIONS[issueId] ?? createDefaultInvestigation(issueId, repositoryId);
  }

  try {
    return await apiRequest<IssueInvestigation>("/bug-investigation/analysis/start", {
      method: "POST",
      body: { issueId, repositoryId },
    });
  } catch {
    return MOCK_INVESTIGATIONS[issueId] ?? createDefaultInvestigation(issueId, repositoryId);
  }
}

/**
 * Subscribes to real-time investigation progress via Server-Sent Events (SSE)
 * when the backend supports it. Returns an unsubscribe function.
 */
export function subscribeToInvestigationProgress(
  issueId: string,
  onUpdate: (investigation: IssueInvestigation) => void,
  onError?: (err: Event) => void
): () => void {
  if (typeof window === "undefined" || isMockMode() || !API_BASE_URL) {
    return () => {};
  }

  const url = `${API_BASE_URL}/bug-investigation/analysis/${encodeURIComponent(issueId)}/stream`;
  const source = new EventSource(url);

  source.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data) as IssueInvestigation;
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

function createDefaultInvestigation(
  issueId: string,
  repositoryId = "repomate-core"
): IssueInvestigation {
  return {
    id: `inv-${issueId}`,
    issueId,
    repositoryId,
    status: "pending",
    progress: 0,
    startedAt: new Date().toISOString(),
    stages: [
      {
        id: "issue_understanding",
        name: "Issue Understanding",
        description: "Parse issue description, error logs, and reproduction steps.",
        status: "pending",
      },
      {
        id: "repo_context_retrieval",
        name: "Repository Context Retrieval",
        description: "Retrieve indexed repository structure and dependency graph.",
        status: "pending",
      },
      {
        id: "relevant_code_identification",
        name: "Relevant Code Identification",
        description: "Locate candidate files, handlers, and call sites.",
        status: "pending",
      },
      {
        id: "bug_analysis",
        name: "Bug Analysis",
        description: "Analyze control flow, state transitions, and error propagation.",
        status: "pending",
      },
      {
        id: "root_cause_detection",
        name: "Root Cause Detection",
        description: "Pinpoint the exact root cause with supporting code evidence.",
        status: "pending",
      },
      {
        id: "affected_module_identification",
        name: "Affected Module Identification",
        description: "Map direct and indirect downstream module impact.",
        status: "pending",
      },
    ],
    timeline: [],
  };
}
