"use client";

import React from "react";
import { CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";
import { ProgressBar } from "@/components/common/ProgressBar";
import type { InvestigationStage, InvestigationStageStatus } from "@/types";
import styles from "./bug-investigation.module.css";

interface InvestigationProgressProps {
  progress: number;
  status: "pending" | "running" | "completed" | "failed";
  stages: InvestigationStage[];
}

function StageIcon({ status }: { status: InvestigationStageStatus }) {
  switch (status) {
    case "completed":
      return <CheckCircle2 size={16} color="var(--accent-mist)" />;
    case "running":
      return <Loader2 size={16} color="var(--accent-amber)" className="spin" />;
    case "failed":
      return <XCircle size={16} color="var(--accent-blush)" />;
    default:
      return <Circle size={16} color="var(--text-muted)" />;
  }
}

export function InvestigationProgress({
  progress,
  status,
  stages,
}: InvestigationProgressProps) {
  return (
    <div className={styles.card}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <h2 className={styles.cardTitle} style={{ margin: 0 }}>
          Investigation Progress
        </h2>
        <span
          className={`${styles.badge} ${
            status === "completed"
              ? styles.badgeCompleted
              : status === "running"
              ? styles.badgeInProgress
              : status === "failed"
              ? styles.badgeFailed
              : styles.badgePending
          }`}
        >
          {status} · {progress}%
        </span>
      </div>

      <div style={{ marginBottom: 16 }}>
        <ProgressBar value={progress} />
      </div>

      <div className={styles.stageList}>
        {stages.map((stage, idx) => (
          <div key={stage.id} className={styles.stageItem}>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <div style={{ marginTop: 2 }}>
                <StageIcon status={stage.status} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)" }}>
                  {idx + 1}. {stage.name}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>
                  {stage.message || stage.description}
                </div>
              </div>
            </div>
            <span
              className={`${styles.badge} ${
                stage.status === "completed"
                  ? styles.badgeCompleted
                  : stage.status === "running"
                  ? styles.badgeInProgress
                  : stage.status === "failed"
                  ? styles.badgeFailed
                  : styles.badgePending
              }`}
            >
              {stage.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
