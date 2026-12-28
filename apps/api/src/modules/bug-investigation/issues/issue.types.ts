import type { GitHubIssue, GitHubIssueComment, IssuePriority, IssueStatus } from "@repomate/shared";

export interface IssueListFilter {
  repositoryId?: string;
  status?: "all" | IssueStatus;
  priority?: "all" | IssuePriority;
  search?: string;
  page?: number;
  limit?: number;
}

export interface SyncIssuesOptions {
  state?: "open" | "closed" | "all";
  accessToken?: string;
}

export type { GitHubIssue, GitHubIssueComment };
