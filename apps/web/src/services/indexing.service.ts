import { MOCK_INDEXING_HISTORY, MOCK_INDEXING_STATUS } from "@/lib/mock-data";
import { isMockMode, simulateLatency } from "./api";
import type { IndexingRunSummary, IndexingStatus } from "@/types";

/**
 * Automated Repository Indexing Service
 * Backend endpoints are intentionally not hardcoded here until agreed with the backend developer.
 */

export async function getIndexingStatus(repoId: string): Promise<IndexingStatus> {
  if (isMockMode()) {
    const existing = MOCK_INDEXING_STATUS[repoId];
    if (existing) return simulateLatency(structuredClone(existing), 150);

    return simulateLatency(
      {
        repoId,
        jobId: `job_${repoId.slice(0, 6)}`,
        state: "indexed",
        progress: 100,
        currentStage: "completed",
        startedAt: "2026-12-27T11:18:10.000Z",
        finishedAt: "2026-12-27T11:20:00.000Z",
        filesProcessed: 92,
        totalFiles: 92,
        symbolsExtracted: 642,
        chunksGenerated: 2810,
        embeddingsStored: 2810,
        errorsCount: 0,
        warningsCount: 0,
        stages: [
          {
            key: "cloning",
            label: "Fetch Snapshot",
            description: "Synced latest branch snapshot",
            status: "completed",
            durationMs: 11200,
          },
          {
            key: "scanning",
            label: "File Discovery",
            description: "Filtered ignored and binary files",
            status: "completed",
            durationMs: 3100,
          },
          {
            key: "parsing_ast",
            label: "AST Structure Parse",
            description: "Extracted functions, classes, and types",
            status: "completed",
            durationMs: 19400,
          },
          {
            key: "building_graph",
            label: "Dependency Graph",
            description: "Resolved internal module edges",
            status: "completed",
            durationMs: 12800,
          },
          {
            key: "embedding",
            label: "Vector Embeddings",
            description: "Indexed semantic chunks",
            status: "completed",
            durationMs: 26300,
          },
        ],
        logs: [
          {
            id: `log-${repoId}-1`,
            timestamp: "11:20:00",
            level: "success",
            stage: "completed",
            message: "Repository indexing completed with no errors.",
          },
        ],
      },
      150
    );
  }
  throw new Error("Indexing status endpoint not configured yet.");
}

export async function getIndexingHistory(_repoId: string): Promise<IndexingRunSummary[]> {
  if (isMockMode()) {
    return simulateLatency([...MOCK_INDEXING_HISTORY], 140);
  }
  throw new Error("Indexing history endpoint not configured yet.");
}

export async function triggerReindex(repoId: string): Promise<{ jobId: string; startedAt: string }> {
  if (isMockMode()) {
    return simulateLatency(
      {
        jobId: `job_${Date.now().toString(36).slice(-6)}`,
        startedAt: new Date().toISOString(),
      },
      220
    );
  }
  throw new Error(`Trigger re-index endpoint for ${repoId} not configured yet.`);
}
