"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import { FileCode2, Layers3, Network, Sparkles } from "lucide-react";
import { ExpandableSection } from "@/components/common/ExpandableSection";
import { StatCard } from "@/components/common/StatCard";
import { LoadingState } from "@/components/common/StateFeedback";
import { FileTreeExplorer } from "@/components/repositories/FileTreeExplorer";
import { IndexingPanel } from "@/components/repositories/IndexingPanel";
import { RepositoryHeader } from "@/components/repositories/RepositoryHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatNumber } from "@/lib/format";
import {
  getIndexingHistory,
  getIndexingStatus,
  triggerReindex,
} from "@/services/indexing.service";
import {
  getFileContent,
  getRepositoryById,
  getRepositoryFiles,
} from "@/services/repository.service";
import type {
  FileContentResult,
  FileTreeNode,
  IndexingRunSummary,
  IndexingStatus,
  Repository,
} from "@/types";

export default function RepositoryDetailPage({
  params,
}: {
  params: Promise<{ repoId: string }>;
}) {
  const { repoId } = use(params);
  const [repository, setRepository] = useState<Repository | null>(null);
  const [tree, setTree] = useState<FileTreeNode[]>([]);
  const [selectedPath, setSelectedPath] = useState<string | null>("src/indexer/pipeline.ts");
  const [fileContent, setFileContent] = useState<FileContentResult | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [indexingStatus, setIndexingStatus] = useState<IndexingStatus | null>(null);
  const [history, setHistory] = useState<IndexingRunSummary[]>([]);
  const [reindexing, setReindexing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getRepositoryById(repoId),
      getRepositoryFiles(repoId),
      getIndexingStatus(repoId),
      getIndexingHistory(repoId),
    ])
      .then(([repo, fileTree, idxStatus, idxHistory]) => {
        if (!active) return;
        setRepository(repo);
        setTree(fileTree);
        setIndexingStatus(idxStatus);
        setHistory(idxHistory);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [repoId]);

  useEffect(() => {
    if (!selectedPath) return;
    let active = true;
    setLoadingFile(true);
    getFileContent(repoId, selectedPath)
      .then((res) => {
        if (active) setFileContent(res);
      })
      .finally(() => {
        if (active) setLoadingFile(false);
      });
    return () => {
      active = false;
    };
  }, [repoId, selectedPath]);

  const handleReindex = useCallback(async () => {
    if (reindexing || !indexingStatus) return;
    setReindexing(true);
    const { jobId, startedAt } = await triggerReindex(repoId);

    const stageList = indexingStatus.stages.map((s) => ({
      ...s,
      status: "pending" as const,
      durationMs: undefined,
    }));

    setIndexingStatus((prev) =>
      prev
        ? {
            ...prev,
            jobId,
            startedAt,
            state: "indexing",
            progress: 10,
            stages: stageList.map((s, idx) =>
              idx === 0 ? { ...s, status: "active" } : s
            ),
            logs: [
              {
                id: `sim-start-${Date.now()}`,
                timestamp: new Date().toTimeString().slice(0, 8),
                level: "info",
                stage: "cloning",
                message: `Started manual re-index job ${jobId}.`,
              },
              ...prev.logs.slice(0, 6),
            ],
          }
        : prev
    );

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      const pct = Math.min(100, step * 20);
      setIndexingStatus((prev) => {
        if (!prev) return prev;
        const done = step >= prev.stages.length;
        return {
          ...prev,
          state: done ? "indexed" : "indexing",
          progress: pct,
          finishedAt: done ? new Date().toISOString() : null,
          stages: prev.stages.map((stage, idx) => {
            if (idx < step) {
              return { ...stage, status: "completed", durationMs: 2400 + idx * 900 };
            }
            if (idx === step && !done) {
              return { ...stage, status: "active" };
            }
            return stage;
          }),
          logs: done
            ? [
                {
                  id: `sim-done-${Date.now()}`,
                  timestamp: new Date().toTimeString().slice(0, 8),
                  level: "success",
                  stage: "completed",
                  message: `Job ${jobId} completed successfully.`,
                },
                ...prev.logs,
              ]
            : prev.logs,
        };
      });

      if (step >= 5) {
        clearInterval(interval);
        setReindexing(false);
      }
    }, 650);
  }, [reindexing, indexingStatus, repoId]);

  if (loading) {
    return (
      <div className="pageContainer">
        <LoadingState message="Loading repository workspace..." />
      </div>
    );
  }

  if (!repository) {
    return (
      <div className="pageContainer">
        <EmptyState
          icon={<FileCode2 size={20} />}
          title="Repository not found"
          description={`We could not find repository "${repoId}" in the current workspace.`}
        />
      </div>
    );
  }

  const expandIndexingByDefault =
    reindexing || indexingStatus?.state === "indexing" || indexingStatus?.state === "error";

  return (
    <div className="pageContainer">
      <RepositoryHeader
        repository={repository}
        onReindex={handleReindex}
        reindexing={reindexing}
      />

      <div className="statsGrid">
        <StatCard
          label="Source Files"
          value={formatNumber(repository.totalFiles)}
          meta={`${formatNumber(repository.totalLines)} lines of code`}
          icon={<FileCode2 size={16} />}
        />
        <StatCard
          label="AST Symbols"
          value={formatNumber(repository.totalSymbols)}
          meta="Classes, functions & types"
          icon={<Layers3 size={16} />}
        />
        <StatCard
          label="Dependencies"
          value={formatNumber(repository.dependencyCount)}
          meta={
            repository.circularDepsCount > 0
              ? `${repository.circularDepsCount} circular cycles flagged`
              : "No circular cycles"
          }
          metaTone={repository.circularDepsCount > 0 ? "warning" : "positive"}
          icon={<Network size={16} />}
        />
        <StatCard
          label="Semantic Chunks"
          value={formatNumber(repository.totalChunks)}
          meta="Indexed for retrieval"
          metaTone="positive"
          icon={<Sparkles size={16} />}
        />
      </div>

      <FileTreeExplorer
        tree={tree}
        selectedPath={selectedPath}
        fileContent={fileContent}
        loadingFile={loadingFile}
        onSelectFile={setSelectedPath}
      />

      {indexingStatus && (
        <ExpandableSection
          title="Indexing Pipeline, Logs & History"
          meta={`${indexingStatus.state} · ${indexingStatus.progress}%`}
          defaultOpen={expandIndexingByDefault}
        >
          <IndexingPanel
            status={indexingStatus}
            history={history}
            onReindex={handleReindex}
            reindexing={reindexing}
          />
        </ExpandableSection>
      )}
    </div>
  );
}
