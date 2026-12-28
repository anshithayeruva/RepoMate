import { ApiClientError, apiRequest } from "./api";
import type {
  ConnectRepositoryInput,
  FileContentResult,
  FileTreeNode,
  Repository,
} from "@/types";

export async function listRepositories(): Promise<Repository[]> {
  return apiRequest<Repository[]>("/repositories");
}

export async function getRepositoryById(repoId: string): Promise<Repository | null> {
  try {
    return await apiRequest<Repository>(`/repositories/${encodeURIComponent(repoId)}`);
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function connectRepository(input: ConnectRepositoryInput): Promise<Repository> {
  return apiRequest<Repository>("/repositories", {
    method: "POST",
    body: input,
  });
}

export async function getRepositoryFiles(repoId: string): Promise<FileTreeNode[]> {
  return apiRequest<FileTreeNode[]>(`/repositories/${encodeURIComponent(repoId)}/files`);
}

export async function getFileContent(
  repoId: string,
  filePath: string
): Promise<FileContentResult> {
  return apiRequest<FileContentResult>(
    `/repositories/${encodeURIComponent(repoId)}/files/content`,
    {
      query: { path: filePath },
    }
  );
}
