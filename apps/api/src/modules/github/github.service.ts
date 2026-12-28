import crypto from "crypto";
import zlib from "zlib";
import type { GitHubRepoMetadata } from "@repomate/shared";
import { env } from "../../config/env";
import { BadRequestError, ExternalServiceError, UnauthorizedError } from "../../utils/errors";

interface ParsedGitHubRepo {
  owner: string;
  repo: string;
}

export interface GitHubTreeEntry {
  path: string;
  mode: string;
  type: "blob" | "tree" | "commit";
  sha: string;
  size?: number;
}

interface GitHubRepoApiResponse {
  name: string;
  full_name: string;
  description: string | null;
  default_branch: string;
  private: boolean;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  owner: { login: string };
}

interface GitHubBranchApiResponse {
  commit: {
    sha: string;
    commit: {
      message: string;
    };
  };
}

interface GitHubTreeApiResponse {
  sha: string;
  truncated: boolean;
  tree: GitHubTreeEntry[];
}

interface GitHubContentApiResponse {
  content?: string;
  encoding?: string;
  size?: number;
}

export interface GitHubIssueApiItem {
  id: number;
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  html_url: string;
  user: { login: string } | null;
  labels: Array<{ name?: string } | string>;
  assignees: Array<{ login: string }>;
  comments: number;
  created_at: string;
  updated_at: string;
  pull_request?: unknown;
}

export interface GitHubIssueCommentApiItem {
  id: number;
  body: string | null;
  user: { login: string } | null;
  created_at: string;
}

export class GitHubService {
  public parseRepoIdentifier(urlOrSlug: string): ParsedGitHubRepo {
    const trimmed = urlOrSlug.trim().replace(/\.git$/i, "").replace(/\/+$/, "");

    if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(trimmed)) {
      const [owner, repo] = trimmed.split("/");
      return { owner, repo };
    }

    const match = trimmed.match(/github\.com\/([^/\s]+)\/([^/\s]+)/i);
    if (!match) {
      throw new BadRequestError(
        `Invalid GitHub repository URL or slug: "${urlOrSlug}". Expected https://github.com/owner/repo or owner/repo.`
      );
    }

    return { owner: match[1], repo: match[2] };
  }

  public isAuthConfigured(): boolean {
    return Boolean(env.GITHUB_TOKEN || (env.GITHUB_APP_ID && env.GITHUB_APP_PRIVATE_KEY));
  }

  private createAppJwt(): string {
    if (!env.GITHUB_APP_ID || !env.GITHUB_APP_PRIVATE_KEY) {
      throw new UnauthorizedError("GitHub App credentials are not configured.");
    }

    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(
      JSON.stringify({
        iat: now - 60,
        exp: now + 540,
        iss: env.GITHUB_APP_ID,
      })
    ).toString("base64url");

    const privateKey = env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g, "\n");
    const signer = crypto.createSign("RSA-SHA256");
    signer.update(`${header}.${payload}`);
    const signature = signer.sign(privateKey, "base64url");
    return `${header}.${payload}.${signature}`;
  }

  private async resolveAuthToken(owner: string, repo: string, explicitToken?: string): Promise<string | undefined> {
    if (explicitToken?.trim()) {
      return explicitToken.trim();
    }
    if (env.GITHUB_TOKEN?.trim()) {
      return env.GITHUB_TOKEN.trim();
    }
    if (env.GITHUB_APP_ID && env.GITHUB_APP_PRIVATE_KEY) {
      try {
        const jwt = this.createAppJwt();
        const instRes = await fetch(`${env.GITHUB_API_URL}/repos/${owner}/${repo}/installation`, {
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${jwt}`,
            "User-Agent": "RepoMate-Backend",
          },
        });
        if (!instRes.ok) return undefined;
        const inst = (await instRes.json()) as { id: number };
        const tokenRes = await fetch(`${env.GITHUB_API_URL}/app/installations/${inst.id}/access_tokens`, {
          method: "POST",
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${jwt}`,
            "User-Agent": "RepoMate-Backend",
          },
        });
        if (!tokenRes.ok) return undefined;
        const tokenBody = (await tokenRes.json()) as { token: string };
        return tokenBody.token;
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  private async requestGitHub<T>(
    apiPath: string,
    owner: string,
    repo: string,
    explicitToken?: string
  ): Promise<T> {
    const token = await this.resolveAuthToken(owner, repo, explicitToken);
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "RepoMate-Backend",
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${env.GITHUB_API_URL}${apiPath}`, { headers });

    if (response.status === 401) {
      throw new UnauthorizedError("GitHub authentication failed. Check GITHUB_TOKEN or repository access token.");
    }

    if (response.status === 403 || response.status === 429) {
      throw new ExternalServiceError(
        "GitHub API rate limit exceeded or access forbidden. Configure GITHUB_TOKEN for higher limits.",
        response.status
      );
    }

    if (response.status === 404) {
      throw new ExternalServiceError(
        `GitHub repository or resource not found (${owner}/${repo}). Ensure the repository exists and is accessible.`,
        404
      );
    }

    if (!response.ok) {
      const text = await response.text();
      throw new ExternalServiceError(`GitHub API error (${response.status}): ${text}`, response.status);
    }

    return (await response.json()) as T;
  }

  public async getRepositoryMetadata(
    urlOrSlug: string,
    branch?: string,
    explicitToken?: string
  ): Promise<GitHubRepoMetadata> {
    const { owner, repo } = this.parseRepoIdentifier(urlOrSlug);
    const repoData = await this.requestGitHub<GitHubRepoApiResponse>(
      `/repos/${owner}/${repo}`,
      owner,
      repo,
      explicitToken
    );

    const targetBranch = branch?.trim() || repoData.default_branch || "main";
    let lastCommitSha = "pending";
    let lastCommitMessage = "Initial repository connection";

    try {
      const branchData = await this.requestGitHub<GitHubBranchApiResponse>(
        `/repos/${owner}/${repo}/branches/${encodeURIComponent(targetBranch)}`,
        owner,
        repo,
        explicitToken
      );
      lastCommitSha = branchData.commit.sha.slice(0, 7);
      lastCommitMessage = branchData.commit.commit.message.split("\n")[0] ?? lastCommitMessage;
    } catch {
      // Empty repositories have no branches/commits yet
    }

    return {
      owner: repoData.owner.login,
      name: repoData.name,
      fullName: repoData.full_name,
      description: repoData.description ?? "",
      defaultBranch: targetBranch,
      visibility: repoData.private ? "private" : "public",
      url: repoData.html_url,
      primaryLanguage: repoData.language ?? "Unknown",
      stars: repoData.stargazers_count ?? 0,
      lastCommitSha,
      lastCommitMessage,
      updatedAt: repoData.updated_at ?? new Date().toISOString(),
    };
  }

  public async getRepositoryTree(
    owner: string,
    repo: string,
    branch: string,
    explicitToken?: string
  ): Promise<GitHubTreeEntry[]> {
    const data = await this.requestGitHub<GitHubTreeApiResponse>(
      `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      owner,
      repo,
      explicitToken
    );
    return data.tree.filter((entry) => entry.type === "blob");
  }

  public async getFileContent(
    owner: string,
    repo: string,
    filePath: string,
    ref: string,
    explicitToken?: string
  ): Promise<string> {
    const encodedPath = filePath
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");

    const data = await this.requestGitHub<GitHubContentApiResponse>(
      `/repos/${owner}/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`,
      owner,
      repo,
      explicitToken
    );

    if (!data.content) {
      return "";
    }

    if (data.encoding === "base64") {
      return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
    }

    return data.content;
  }

  /**
   * Downloads the entire repository tarball in a single request and extracts file contents in memory.
   */
  public async getRepositoryArchiveFiles(
    owner: string,
    repo: string,
    branch: string,
    explicitToken?: string
  ): Promise<Array<{ path: string; sizeBytes: number; content: string }>> {
    const token = await this.resolveAuthToken(owner, repo, explicitToken);
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "RepoMate-Backend",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
      `${env.GITHUB_API_URL}/repos/${owner}/${repo}/tarball/${encodeURIComponent(branch)}`,
      { headers, redirect: "follow" }
    );

    if (!response.ok) {
      throw new ExternalServiceError(
        `Failed to download repository archive (${response.status})`,
        response.status
      );
    }

    const compressed = Buffer.from(await response.arrayBuffer());
    const tar = zlib.gunzipSync(compressed);
    const files: Array<{ path: string; sizeBytes: number; content: string }> = [];

    let offset = 0;
    let paxPathOverride: string | null = null;

    while (offset + 512 <= tar.length) {
      const header = tar.subarray(offset, offset + 512);
      const isZeroBlock = header.every((b) => b === 0);
      if (isZeroBlock) break;

      const rawName = header.subarray(0, 100).toString("utf8").replace(/\0.*$/, "");
      const rawSize = header.subarray(124, 136).toString("utf8").replace(/\0.*$/, "").trim();
      const typeFlag = String.fromCharCode(header[156]);
      const prefix = header.subarray(345, 500).toString("utf8").replace(/\0.*$/, "");
      const size = rawSize ? parseInt(rawSize, 8) : 0;

      offset += 512;
      const dataBlocksBytes = Math.ceil(size / 512) * 512;
      const fileData = tar.subarray(offset, offset + size);
      offset += dataBlocksBytes;

      if (typeFlag === "x") {
        const paxText = fileData.toString("utf8");
        const pathMatch = paxText.match(/\d+\s+path=([^\n]+)/);
        if (pathMatch) {
          paxPathOverride = pathMatch[1];
        }
        continue;
      }

      const fullEntryName = paxPathOverride ?? (prefix ? `${prefix}/${rawName}` : rawName);
      paxPathOverride = null;

      if (typeFlag !== "0" && typeFlag !== "\0") {
        continue;
      }

      const slashIdx = fullEntryName.indexOf("/");
      const repoRelPath = slashIdx >= 0 ? fullEntryName.slice(slashIdx + 1) : fullEntryName;
      if (!repoRelPath || fileData.includes(0)) {
        continue;
      }

      files.push({
        path: repoRelPath,
        sizeBytes: size,
        content: fileData.toString("utf8"),
      });
    }

    return files;
  }

  public async listRepositoryIssues(
    owner: string,
    repo: string,
    options: { state?: "open" | "closed" | "all"; page?: number; perPage?: number } = {},
    explicitToken?: string
  ): Promise<GitHubIssueApiItem[]> {
    const state = options.state ?? "all";
    const page = options.page ?? 1;
    const perPage = options.perPage ?? 50;

    const items = await this.requestGitHub<GitHubIssueApiItem[]>(
      `/repos/${owner}/${repo}/issues?state=${state}&page=${page}&per_page=${perPage}&sort=updated&direction=desc`,
      owner,
      repo,
      explicitToken
    );

    // GitHub's /issues endpoint includes PRs; exclude pull requests for bug investigation
    return items.filter((item) => !item.pull_request);
  }

  public async getIssue(
    owner: string,
    repo: string,
    issueNumber: number,
    explicitToken?: string
  ): Promise<GitHubIssueApiItem> {
    const item = await this.requestGitHub<GitHubIssueApiItem>(
      `/repos/${owner}/${repo}/issues/${issueNumber}`,
      owner,
      repo,
      explicitToken
    );

    if (item.pull_request) {
      throw new BadRequestError(`#${issueNumber} is a pull request, not a bug issue.`);
    }

    return item;
  }

  public async getIssueComments(
    owner: string,
    repo: string,
    issueNumber: number,
    explicitToken?: string
  ): Promise<GitHubIssueCommentApiItem[]> {
    return this.requestGitHub<GitHubIssueCommentApiItem[]>(
      `/repos/${owner}/${repo}/issues/${issueNumber}/comments?per_page=100`,
      owner,
      repo,
      explicitToken
    );
  }
}

export const githubService = new GitHubService();
