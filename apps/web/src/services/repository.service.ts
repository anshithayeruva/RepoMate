import { MOCK_FILE_CONTENTS, MOCK_FILE_TREES, MOCK_REPOSITORIES } from "@/lib/mock-data";
import { isMockMode, simulateLatency } from "./api";
import type {
  ConnectRepositoryInput,
  FileContentResult,
  FileTreeNode,
  Repository,
} from "@/types";

const runtimeRepositories: Repository[] = [...MOCK_REPOSITORIES];

/**
 * Repository Service
 * Backend endpoints are intentionally not hardcoded here until agreed with the backend developer.
 */

export async function listRepositories(): Promise<Repository[]> {
  if (isMockMode()) {
    return simulateLatency([...runtimeRepositories], 180);
  }
  throw new Error("Repository list endpoint not configured yet.");
}

export async function getRepositoryById(repoId: string): Promise<Repository | null> {
  if (isMockMode()) {
    const repo = runtimeRepositories.find((r) => r.id === repoId) ?? null;
    return simulateLatency(repo, 140);
  }
  throw new Error("Repository detail endpoint not configured yet.");
}

export async function connectRepository(input: ConnectRepositoryInput): Promise<Repository> {
  if (isMockMode()) {
    const cleaned = input.url.trim().replace(/\.git$/, "");
    const parts = cleaned.split("/").filter(Boolean);
    const repoName = parts[parts.length - 1] ?? "new-repository";
    const owner = parts[parts.length - 2] ?? "workspace";
    const slug = repoName.toLowerCase().replace(/[^a-z0-9-]+/g, "-");

    const newRepo: Repository = {
      id: `${slug}-${Date.now().toString(36).slice(-4)}`,
      name: repoName,
      fullName: `${owner}/${repoName}`,
      description: "Repository connected via RepoMate UI (mock mode). Ready for automated indexing.",
      defaultBranch: input.branch?.trim() || "main",
      provider: input.provider,
      url: input.url.trim(),
      visibility: input.visibility ?? "private",
      status: "queued",
      primaryLanguage: "TypeScript",
      languages: [
        { language: "TypeScript", percentage: 100, files: 1, lines: 0, color: "#DCE7E8" },
      ],
      totalFiles: 0,
      totalLines: 0,
      totalSymbols: 0,
      totalChunks: 0,
      dependencyCount: 0,
      circularDepsCount: 0,
      lastCommitSha: "pending",
      lastCommitMessage: "Awaiting initial snapshot sync",
      lastIndexedAt: null,
      updatedAt: new Date().toISOString(),
    };

    runtimeRepositories.unshift(newRepo);
    return simulateLatency(newRepo, 260);
  }
  throw new Error("Connect repository endpoint not configured yet.");
}

export async function getRepositoryFiles(repoId: string): Promise<FileTreeNode[]> {
  if (isMockMode()) {
    const tree = MOCK_FILE_TREES[repoId] ?? MOCK_FILE_TREES["repomate-core"] ?? [];
    return simulateLatency(tree, 140);
  }
  throw new Error("Repository file tree endpoint not configured yet.");
}

export async function getFileContent(
  _repoId: string,
  filePath: string
): Promise<FileContentResult> {
  if (isMockMode()) {
    const found = MOCK_FILE_CONTENTS[filePath];
    if (found) return simulateLatency(found, 110);

    const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
    const langMap: Record<string, string> = {
      ts: "TypeScript",
      tsx: "TypeScript",
      js: "JavaScript",
      py: "Python",
      sql: "SQL",
      json: "JSON",
      md: "Markdown",
      yml: "YAML",
      yaml: "YAML",
    };

    return simulateLatency(
      {
        path: filePath,
        language: langMap[ext] ?? "Text",
        lines: 18,
        sizeBytes: 640,
        lastModified: new Date().toISOString(),
        symbols: [],
        content: `// Preview unavailable in mock mode for ${filePath}\n// Connect the backend file-content endpoint to load live source code.\n`,
      },
      110
    );
  }
  throw new Error("File content endpoint not configured yet.");
}
