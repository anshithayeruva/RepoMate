import { apiRequest } from "./api";
import type { IndexingRunSummary, IndexingStatus } from "@/types";

export async function getIndexingStatus(repoId: string): Promise<IndexingStatus> {
  return apiRequest<IndexingStatus>(`/repositories/${encodeURIComponent(repoId)}/indexing/status`);
}

export async function getIndexingHistory(repoId: string): Promise<IndexingRunSummary[]> {
  return apiRequest<IndexingRunSummary[]>(
    `/repositories/${encodeURIComponent(repoId)}/indexing/history`
  );
}

export async function triggerReindex(
  repoId: string
): Promise<{ jobId: string; startedAt: string }> {
  return apiRequest<{ jobId: string; startedAt: string }>(
    `/repositories/${encodeURIComponent(repoId)}/indexing/reindex`,
    {
      method: "POST",
      body: { trigger: "manual" },
    }
  );
}
