import { apiRequest, isMockMode } from "./api";
import { MOCK_ISSUES } from "./bug-investigation.mock";
import type { GitHubIssue } from "@/types";

export interface ListIssuesParams {
  repositoryId?: string;
  status?: string;
  priority?: string;
  search?: string;
}

export async function listIssues(params: ListIssuesParams = {}): Promise<GitHubIssue[]> {
  if (isMockMode()) {
    return filterMockIssues(params);
  }

  try {
    return await apiRequest<GitHubIssue[]>("/bug-investigation/issues", {
      query: {
        repositoryId: params.repositoryId,
        status: params.status,
        priority: params.priority,
        search: params.search,
      },
    });
  } catch {
    // Fallback to mock data until Module 2 backend endpoints are implemented
    return filterMockIssues(params);
  }
}

export async function getIssueById(issueId: string): Promise<GitHubIssue | null> {
  if (isMockMode()) {
    return MOCK_ISSUES.find((i) => i.id === issueId) ?? null;
  }

  try {
    return await apiRequest<GitHubIssue>(
      `/bug-investigation/issues/${encodeURIComponent(issueId)}`
    );
  } catch {
    return MOCK_ISSUES.find((i) => i.id === issueId) ?? null;
  }
}

export async function syncGitHubIssues(repositoryId: string): Promise<GitHubIssue[]> {
  if (isMockMode()) {
    return filterMockIssues({ repositoryId });
  }

  try {
    return await apiRequest<GitHubIssue[]>("/bug-investigation/issues/sync", {
      method: "POST",
      body: { repositoryId },
    });
  } catch {
    return filterMockIssues({ repositoryId });
  }
}

function filterMockIssues(params: ListIssuesParams): GitHubIssue[] {
  return MOCK_ISSUES.filter((issue) => {
    if (params.status && params.status !== "all" && issue.status !== params.status) {
      return false;
    }
    if (params.priority && params.priority !== "all" && issue.priority !== params.priority) {
      return false;
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      const matchesTitle = issue.title.toLowerCase().includes(q);
      const matchesNumber = String(issue.number).includes(q);
      const matchesLabel = issue.labels.some((l) => l.toLowerCase().includes(q));
      if (!matchesTitle && !matchesNumber && !matchesLabel) return false;
    }
    return true;
  });
}
