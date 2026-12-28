"use client";

import React from "react";
import { AgentStatusBadge } from "./agent-status-badge";
import type { WorkflowStage } from "@/types";
import agentStyles from "./agents.module.css";

interface WorkflowPipelineProps {
  stages: WorkflowStage[];
  selectedStageId?: string;
  onSelectStage?: (stage: WorkflowStage) => void;
}

export function WorkflowPipeline({
  stages,
  selectedStageId,
  onSelectStage,
}: WorkflowPipelineProps) {
  return (
    <div className={agentStyles.pipeline}>
      {stages.map((stage) => {
        const statusClass =
          stage.status === "running"
            ? agentStyles.pipelineStageRunning
            : stage.status === "completed"
            ? agentStyles.pipelineStageCompleted
            : stage.status === "failed"
            ? agentStyles.pipelineStageFailed
            : "";

        return (
          <button
            key={stage.id}
            type="button"
            onClick={() => onSelectStage?.(stage)}
            className={`${agentStyles.pipelineStage} ${statusClass}`}
            style={{
              borderColor:
                selectedStageId === stage.id ? "var(--text-primary)" : undefined,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>
                STAGE {stage.order}
              </span>
              <AgentStatusBadge status={stage.status} />
            </div>

            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
              {stage.name}
            </div>

            <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
              {stage.assignedAgentName}
            </div>

            {stage.durationMs !== undefined && (
              <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                {(stage.durationMs / 1000).toFixed(1)}s
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
