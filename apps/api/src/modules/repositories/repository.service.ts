import path from "path";
import { prisma, type Repository as DbRepository } from "@repomate/database";
import type {
  ConnectRepositoryInput,
  FileContentResult,
  FileTreeNode,
  LanguageStat,
  Repository,
  RepositoryStatus,
} from "@repomate/shared";
import { BadRequestError, NotFoundError } from "../../utils/errors";
import { githubService } from "../github/github.service";
import { indexingService } from "../indexing/indexing.service";

function toRepositoryDto(row: DbRepository): Repository {
  const languages = Array.isArray(row.languages)
    ? (row.languages as unknown as LanguageStat[])
    : [];

  return {
    id: row.id,
    name: row.name,
    fullName: row.fullName,
    description: row.description,
    defaultBranch: row.defaultBranch,
    provider: row.provider as Repository["provider"],
    url: row.url,
    visibility: row.visibility as Repository["visibility"],
    status: row.status as RepositoryStatus,
    primaryLanguage: row.primaryLanguage,
    languages,
    totalFiles: row.totalFiles,
    totalLines: row.totalLines,
    totalSymbols: row.totalSymbols,
    totalChunks: row.totalChunks,
    dependencyCount: row.dependencyCount,
    circularDepsCount: row.circularDepsCount,
    stars: row.stars ?? undefined,
    lastCommitSha: row.lastCommitSha,
    lastCommitMessage: row.lastCommitMessage,
    lastIndexedAt: row.lastIndexedAt ? row.lastIndexedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class RepositoryService {
  public async listRepositories(): Promise<Repository[]> {
    const rows = await prisma.repository.findMany({
      orderBy: { updatedAt: "desc" },
    });
    return rows.map(toRepositoryDto);
  }

  public async getRepositoryById(repoId: string): Promise<Repository> {
    const row = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!row) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    return toRepositoryDto(row);
  }

  public async connectRepository(input: ConnectRepositoryInput): Promise<Repository> {
    const normalizedUrl = input.url.trim().replace(/\.git$/i, "").replace(/\/+$/, "");

    let name = "repository";
    let fullName = normalizedUrl;
    let description = "";
    let defaultBranch = input.branch?.trim() || "main";
    let visibility = input.visibility ?? "public";
    let primaryLanguage = "Unknown";
    let stars: number | null = null;
    let lastCommitSha = "pending";
    let lastCommitMessage = "Awaiting initial index";
    let canonicalUrl = normalizedUrl;

    if (input.provider === "github") {
      const meta = await githubService.getRepositoryMetadata(
        normalizedUrl,
        input.branch,
        input.accessToken
      );
      name = meta.name;
      fullName = meta.fullName;
      description = meta.description;
      defaultBranch = input.branch?.trim() || meta.defaultBranch;
      visibility = input.visibility ?? meta.visibility;
      primaryLanguage = meta.primaryLanguage;
      stars = meta.stars;
      lastCommitSha = meta.lastCommitSha;
      lastCommitMessage = meta.lastCommitMessage;
      canonicalUrl = meta.url;
    } else {
      const parts = normalizedUrl.split(/[/\\]/).filter(Boolean);
      name = parts[parts.length - 1] ?? "repository";
      fullName = parts.length >= 2 ? `${parts[parts.length - 2]}/${name}` : name;
    }

    const slug = fullName.toLowerCase().replace(/[^a-z0-9-]+/g, "-");

    const repo = await prisma.repository.upsert({
      where: { fullName },
      update: {
        defaultBranch,
        description,
        visibility,
        primaryLanguage,
        stars,
        lastCommitSha,
        lastCommitMessage,
        status: "queued",
      },
      create: {
        slug,
        name,
        fullName,
        description,
        defaultBranch,
        provider: input.provider,
        url: canonicalUrl,
        visibility,
        status: "queued",
        primaryLanguage,
        languages: [],
        stars,
        lastCommitSha,
        lastCommitMessage,
      },
    });

    await indexingService.startIndexingJob(repo.id, {
      branch: defaultBranch,
      trigger: "manual",
      accessToken: input.accessToken,
    });

    const refreshed = await prisma.repository.findUniqueOrThrow({ where: { id: repo.id } });
    return toRepositoryDto(refreshed);
  }

  public async deleteRepository(repoId: string): Promise<void> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    await prisma.repository.delete({ where: { id: repo.id } });
  }

  public async getRepositoryFiles(repoId: string): Promise<FileTreeNode[]> {
    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const files = await prisma.indexedFile.findMany({
      where: { repositoryId: repo.id },
      orderBy: { path: "asc" },
      select: {
        id: true,
        path: true,
        name: true,
        language: true,
        sizeBytes: true,
        lines: true,
        symbolCount: true,
        indexed: true,
      },
    });

    const rootNodes: FileTreeNode[] = [];
    const dirMap = new Map<string, FileTreeNode>();

    const ensureDir = (dirPath: string): FileTreeNode => {
      const existing = dirMap.get(dirPath);
      if (existing) return existing;

      const name = path.posix.basename(dirPath);
      const node: FileTreeNode = {
        id: `dir-${dirPath}`,
        name,
        path: dirPath,
        type: "directory",
        children: [],
      };
      dirMap.set(dirPath, node);

      const parentPath = path.posix.dirname(dirPath);
      if (parentPath === "." || parentPath === "") {
        rootNodes.push(node);
      } else {
        const parent = ensureDir(parentPath);
        parent.children = parent.children ?? [];
        parent.children.push(node);
      }

      return node;
    };

    for (const file of files) {
      const fileNode: FileTreeNode = {
        id: file.id,
        name: file.name,
        path: file.path,
        type: "file",
        language: file.language,
        sizeBytes: file.sizeBytes,
        lines: file.lines,
        symbolCount: file.symbolCount,
        indexed: file.indexed,
      };

      const parentPath = path.posix.dirname(file.path);
      if (parentPath === "." || parentPath === "") {
        rootNodes.push(fileNode);
      } else {
        const parent = ensureDir(parentPath);
        parent.children = parent.children ?? [];
        parent.children.push(fileNode);
      }
    }

    const sortTree = (nodes: FileTreeNode[]): void => {
      nodes.sort((a, b) => {
        if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      for (const node of nodes) {
        if (node.children) sortTree(node.children);
      }
    };

    sortTree(rootNodes);
    return rootNodes;
  }

  public async getFileContent(repoId: string, filePath: string): Promise<FileContentResult> {
    if (!filePath.trim()) {
      throw new BadRequestError("Query parameter 'path' is required");
    }

    const repo = await prisma.repository.findFirst({
      where: { OR: [{ id: repoId }, { slug: repoId }] },
    });

    if (!repo) {
      throw new NotFoundError(`Repository "${repoId}" not found`);
    }

    const normalizedPath = filePath.replace(/\\/g, "/").replace(/^\/+/, "");
    const file = await prisma.indexedFile.findUnique({
      where: {
        repositoryId_path: {
          repositoryId: repo.id,
          path: normalizedPath,
        },
      },
      include: {
        symbols: {
          orderBy: { lineStart: "asc" },
          select: { name: true },
        },
      },
    });

    if (!file) {
      throw new NotFoundError(`File "${normalizedPath}" not found in repository "${repoId}"`);
    }

    return {
      path: file.path,
      language: file.language,
      lines: file.lines,
      sizeBytes: file.sizeBytes,
      lastModified: file.lastModified.toISOString(),
      content: file.content,
      symbols: file.symbols.map((s) => s.name),
    };
  }
}

export const repositoryService = new RepositoryService();
