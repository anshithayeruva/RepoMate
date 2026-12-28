"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { ProgressBar } from "@/components/common/ProgressBar";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatDuration, formatNumber, formatRelativeTime } from "@/lib/format";
import type { IndexingRunSummary, IndexingStage, IndexingStatus } from "@/types";
import styles from "./IndexingPanel.module.css";

export interface IndexingPanelProps {
  status: IndexingStatus;
  history: IndexingRunSummary[];
  onReindex: () => void;
  reindexing: boolean;
}

function StageIcon({ stage }: { stage: IndexingStage }) {
  if (stage.status === "completed") return <CheckCircle2 size={16} color="#A9B9AE" />;
  if (stage.status === "active") return <Loader2 size={16} color="#DCE7E8" className="spin" />;
  if (stage.status === "failed") return <AlertCircle size={16} color="#D48C84" />;
  return <Circle size={16} color="#7F9194" />;
}

export function IndexingPanel({
  status,
  history,
  onReindex,
  reindexing,
}: IndexingPanelProps) {
  const tone =
    status.state === "error"
      ? "coral"
      : status.state === "indexed"
      ? "sage"
      : "mist";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className={styles.grid}>
        <Card>
          <CardHeader
            title="Automated Indexing Pipeline"
            subtitle={`Job ${status.jobId} · Started ${formatRelativeTime(status.startedAt)}`}
            action={
              <Button variant="secondary" size="sm" onClick={onReindex} disabled={reindexing}>
                <RefreshCw size={13} className={reindexing ? "spin" : ""} />
                {reindexing ? "Running..." : "Trigger Re-index"}
              </Button>
            }
          />

          <div className={styles.progressBlock}>
            <div className={styles.progressHeader}>
              <StatusBadge status={reindexing ? "indexing" : status.state} />
              <span className={styles.progressPct}>{status.progress}%</span>
            </div>
            <ProgressBar value={status.progress} tone={tone} height={8} />

            <div className={styles.metricsRow}>
              <div className={styles.metricBox}>
                <div className={styles.metricVal}>
                  {status.filesProcessed}/{status.totalFiles}
                </div>
                <div className={styles.metricLabel}>Files Processed</div>
              </div>
              <div className={styles.metricBox}>
                <div className={styles.metricVal}>
                  {formatNumber(status.symbolsExtracted)}
                </div>
                <div className={styles.metricLabel}>AST Symbols</div>
              </div>
              <div className={styles.metricBox}>
                <div className={styles.metricVal}>
                  {formatNumber(status.chunksGenerated)}
                </div>
                <div className={styles.metricLabel}>Chunks Created</div>
              </div>
              <div className={styles.metricBox}>
                <div className={styles.metricVal}>
                  {formatNumber(status.embeddingsStored)}
                </div>
                <div className={styles.metricLabel}>Embeddings</div>
              </div>
            </div>
          </div>

          <div className={styles.stages}>
            {status.stages.map((stage) => (
              <div
                key={stage.key}
                className={`${styles.stage} ${
                  stage.status === "active"
                    ? styles.stageActive
                    : stage.status === "failed"
                    ? styles.stageFailed
                    : ""
                }`}
              >
                <div className={styles.stageLeft}>
                  <StageIcon stage={stage} />
                  <div>
                    <p className={styles.stageTitle}>{stage.label}</p>
                    <p className={styles.stageDesc}>{stage.description}</p>
                  </div>
                </div>
                <span className={styles.stageTime}>
                  {stage.durationMs !== undefined ? formatDuration(stage.durationMs) : stage.status}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card>
            <CardHeader
              title="Pipeline Logs"
              subtitle={`${status.warningsCount} warnings · ${status.errorsCount} errors`}
            />
            <div className={styles.logs}>
              {status.logs.map((entry) => {
                const levelClass =
                  entry.level === "warn"
                    ? styles.logWarn
                    : entry.level === "error"
                    ? styles.logError
                    : entry.level === "success"
                    ? styles.logSuccess
                    : styles.logInfo;
                return (
                  <div key={entry.id} className={styles.logLine}>
                    <span className={styles.logTime}>{entry.timestamp}</span>
                    <span className={levelClass}>{entry.message}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent Indexing Runs" subtitle="Snapshot audit trail" />
            <div className={styles.tableWrap}>
              <table className={styles.historyTable}>
                <thead>
                  <tr>
                    <th>Commit</th>
                    <th>Trigger</th>
                    <th>Status</th>
                    <th>Duration</th>
                    <th>Chunks</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((run) => (
                    <tr key={run.jobId}>
                      <td>
                        <code>{run.commitSha}</code>
                      </td>
                      <td>
                        <Badge tone="neutral">{run.trigger}</Badge>
                      </td>
                      <td>
                        <StatusBadge status={run.state} />
                      </td>
                      <td>{run.durationSec}s</td>
                      <td>{formatNumber(run.chunksGenerated)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
