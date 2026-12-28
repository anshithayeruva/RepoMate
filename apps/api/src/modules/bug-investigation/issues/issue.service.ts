import { prisma } from "@repomate/database";
import type {
  GitHubIssue,
  GitHubIssueComment,
  IssuePriority,
  IssueStatus,
} from "@repomate/shared";
import { BadRequestError, NotFoundError } from "../../../utils/errors";
import { githubService, type GitHubIssueApiItem } from "../../github/github.service";
import type { IssueListFilter, SyncIssuesOptions } from "./issue.types";

function inferPriority(labels: string[], title: string): IssuePriority {
  const lower = labels.map((l) => l.toLowerCase()).join(" ") + " " + title.toLowerCase();
  if (/(critical|sev-?0|sev-?1|p0|urgent|blocker|crash|security)/.test(lower)) return "critical";
  if (/(high|p1|bug|regression|broken|fail)/.test(lower)) return "high";
  if (/(low|p3|minor|trivial|chore|docs)/.test(lower)) return "low";
  return "medium";
}

function extractErrorLogs(body: string): string | undefined {
  const codeBlockMatch = body.match(/```(?:[\w-]*)\n([\s\S]*?)```/);
  if (codeBlockMatch?.[1] && /(error|exception|stack|at\s+\S+|typeerror|referenceerror)/i.test(codeBlockMatch[1])) {
    return codeBlockMatch[1].trim().slice(0, 4000);
  }
  const stackLine = body
    .split(/\r?\n/)
    .filter((l) => /(Error:|Exception:|^\s+at\s+)/.test(l))
    .slice(0, 15)
    .join("\n");
  return stackLine || undefined;
}

export function mapDbIssueToDto(
  row: {
    id: string;
    number: number;
    title: string;
    description: string;
    repositoryId: string;
    githubUrl: string;
    author: string;
    labels: unknown;
    assignees: unknown;
    priority: string;
    status: string;
    investigationStatus: string;
    errorLogs: string | null;
    commentsCount: number;
    githubCreatedAt: Date;
    githubUpdatedAt: Date;
  },
  repositoryName: string
): GitHubIssue {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    description: row.description,
    repositoryId: row.repositoryId,
    repositoryName,
    githubUrl: row.githubUrl,
    author: row.author,
    labels: Array.isArray(row.labels) ? (row.labels as string[]) : [],
    assignees: Array.isArray(row.assignees) ? (row.assignees as string[]) : [],
    priority: row.priority as IssuePriority,
    status: row.status as IssueStatus,
    investigationStatus: row.investigationStatus as GitHubIssue["investigationStatus"],
    errorLogs: row.errorLogs ?? undefined,
    commentsCount: row.commentsCount,
    createdAt: row.githubCreatedAt.toISOString(),
    updatedAt: row.githubUpdatedAt.toISOString(),
  };
}

export class IssueService {
  private async resolveRepo(repositoryId: string) {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repositoryId }, { slug: repositoryId }] },
    });
    if (!repo) {
      throw new NotFoundError(`Repository "${repositoryId}" not found`);
    }
    return repo;
  }

  public async listIssues(filter: IssueListFilter = {}): Promise<GitHubIssue[]> {
    let resolvedRepoId: string | undefined;
    if (filter.repositoryId) {
      const repo = await this.resolveRepo(filter.repositoryId);
      resolvedRepoId = repo.id;
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 30;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (resolvedRepoId) where.repositoryId = resolvedRepoId;
    if (filter.status && filter.status !== "all") where.status = filter.status;
    if (filter.priority && filter.priority !== "all") where.priority = filter.priority;
    if (filter.search?.trim()) {
      const q = filter.search.trim();
      const num = Number(q);
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        ...(Number.isInteger(num) ? [{ number: num }] : []),
      ];
    }

    const rows = await prisma.gitHubIssue.findMany({
      where,
      include: { repository: { select: { fullName: true } } },
      orderBy: { githubUpdatedAt: "desc" },
      skip,
      take: limit,
    });

    return rows.map((row) => mapDbIssueToDto(row, row.repository.fullName));
  }

  public async getIssueById(issueId: string): Promise<GitHubIssue> {
    const row = await prisma.gitHubIssue.findUnique({
      where: { id: issueId },
      include: { repository: { select: { fullName: true } } },
    });

    if (!row) {
      throw new NotFoundError(`Issue "${issueId}" not found`);
    }

    return mapDbIssueToDto(row, row.repository.fullName);
  }

  public async getIssueByNumber(
    repositoryId: string,
    issueNumber: number,
    explicitToken?: string
  ): Promise<GitHubIssue> {
    if (!Number.isInteger(issueNumber) || issueNumber <= 0) {
      throw new BadRequestError("Issue number must be a positive integer");
    }

    const repo = await this.resolveRepo(repositoryId);
    const existing = await prisma.gitHubIssue.findUnique({
      where: {
        repositoryId_number: {
          repositoryId: repo.id,
          number: issueNumber,
        },
      },
    });

    if (existing) {
      return mapDbIssueToDto(existing, repo.fullName);
    }

    if (repo.provider !== "github") {
      throw new NotFoundError(`Issue #${issueNumber} not found for repository "${repo.fullName}"`);
    }

    const { owner, repo: repoName } = githubService.parseRepoIdentifier(repo.url);
    const ghIssue = await githubService.getIssue(owner, repoName, issueNumber, explicitToken);
    const saved = await this.upsertGitHubIssue(repo.id, ghIssue);
    return mapDbIssueToDto(saved, repo.fullName);
  }

  public async getIssueComments(
    repositoryId: string,
    issueNumber: number,
    explicitToken?: string
  ): Promise<GitHubIssueComment[]> {
    const repo = await this.resolveRepo(repositoryId);
    const issue = await this.getIssueByNumber(repo.id, issueNumber, explicitToken);

    if (repo.provider === "github") {
      try {
        const { owner, repo: repoName } = githubService.parseRepoIdentifier(repo.url);
        const ghComments = await githubService.getIssueComments(
          owner,
          repoName,
          issueNumber,
          explicitToken
        );

        for (const comment of ghComments) {
          await prisma.issueComment.upsert({
            where: {
              issueId_githubCommentId: {
                issueId: issue.id,
                githubCommentId: BigInt(comment.id),
              },
            },
            update: {
              body: comment.body ?? "",
              author: comment.user?.login ?? "unknown",
            },
            create: {
              issueId: issue.id,
              githubCommentId: BigInt(comment.id),
              author: comment.user?.login ?? "unknown",
              body: comment.body ?? "",
              githubCreatedAt: new Date(comment.created_at),
            },
          });
        }
      } catch {
        // Return cached DB comments if GitHub API is temporarily unavailable
      }
    }

    const dbComments = await prisma.issueComment.findMany({
      where: { issueId: issue.id },
      orderBy: { githubCreatedAt: "asc" },
    });

    return dbComments.map((c) => ({
      id: c.id,
      issueId: c.issueId,
      author: c.author,
      body: c.body,
      createdAt: c.githubCreatedAt.toISOString(),
    }));
  }

  public async syncRepositoryIssues(
    repositoryId: string,
    options: SyncIssuesOptions = {}
  ): Promise<GitHubIssue[]> {
    const repo = await this.resolveRepo(repositoryId);

    if (repo.provider !== "github") {
      return this.listIssues({ repositoryId: repo.id });
    }

    const { owner, repo: repoName } = githubService.parseRepoIdentifier(repo.url);
    const ghIssues = await githubService.listRepositoryIssues(
      owner,
      repoName,
      { state: options.state ?? "all", page: 1, perPage: 50 },
      options.accessToken
    );

    for (const ghIssue of ghIssues) {
      await this.upsertGitHubIssue(repo.id, ghIssue);
    }

    return this.listIssues({ repositoryId: repo.id, limit: 50 });
  }

  private async upsertGitHubIssue(repositoryId: string, ghIssue: GitHubIssueApiItem) {
    const labels = ghIssue.labels
      .map((l) => (typeof l === "string" ? l : l.name ?? ""))
      .filter(Boolean);
    const assignees = ghIssue.assignees.map((a) => a.login).filter(Boolean);
    const body = ghIssue.body ?? "";
    const priority = inferPriority(labels, ghIssue.title);
    const errorLogs = extractErrorLogs(body);

    const existing = await prisma.gitHubIssue.findUnique({
      where: {
        repositoryId_number: {
          repositoryId,
          number: ghIssue.number,
        },
      },
    });

    const mappedStatus: IssueStatus =
      ghIssue.state === "closed"
        ? "closed"
        : existing?.investigationStatus === "completed"
          ? "investigated"
          : existing?.investigationStatus === "in_progress"
            ? "in_progress"
            : "open";

    return prisma.gitHubIssue.upsert({
      where: {
        repositoryId_number: {
          repositoryId,
          number: ghIssue.number,
        },
      },
      update: {
        title: ghIssue.title,
        description: body,
        githubUrl: ghIssue.html_url,
        author: ghIssue.user?.login ?? "unknown",
        labels,
        assignees,
        priority,
        status: mappedStatus,
        errorLogs: errorLogs ?? null,
        commentsCount: ghIssue.comments ?? 0,
        githubUpdatedAt: new Date(ghIssue.updated_at),
      },
      create: {
        repositoryId,
        githubIssueId: BigInt(ghIssue.id),
        number: ghIssue.number,
        title: ghIssue.title,
        description: body,
        githubUrl: ghIssue.html_url,
        author: ghIssue.user?.login ?? "unknown",
        labels,
        assignees,
        priority,
        status: mappedStatus,
        investigationStatus: "not_started",
        errorLogs: errorLogs ?? null,
        commentsCount: ghIssue.comments ?? 0,
        githubCreatedAt: new Date(ghIssue.created_at),
        githubUpdatedAt: new Date(ghIssue.updated_at),
      },
    });
  }
}

export const issueService = new IssueService();
