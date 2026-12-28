import { ApiClientError, apiRequest } from "./api";
import type { GitHubIssue } from "@/types";

export interface ListIssuesParams {
  repositoryId?: string;
  status?: string;
  priority?: string;
  search?: string;
}

export async function listIssues(params: ListIssuesParams = {}): Promise<GitHubIssue[]> {
  return apiRequest<GitHubIssue[]>("/bug-investigation/issues", {
    query: {
      repositoryId: params.repositoryId,
      status: params.status,
      priority: params.priority,
      search: params.search,
    },
  });
}

export async function getIssueById(issueId: string): Promise<GitHubIssue | null> {
  try {
    return await apiRequest<GitHubIssue>(
      `/bug-investigation/issues/${encodeURIComponent(issueId)}`
    );
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function syncGitHubIssues(repositoryId: string): Promise<GitHubIssue[]> {
  return apiRequest<GitHubIssue[]>("/bug-investigation/issues/sync", {
    method: "POST",
    body: { repositoryId },
  });
}
