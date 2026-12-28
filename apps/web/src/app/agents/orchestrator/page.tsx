"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, CheckCircle2, RefreshCw, Workflow as WorkflowIcon, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/common/StatCard";
import { ProgressBar } from "@/components/common/ProgressBar";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { AgentStatusBadge } from "@/components/agents/agent-status-badge";
import { WorkflowPipeline } from "@/components/agents/workflow-pipeline";
import { WorkflowHistoryTable } from "@/components/agents/workflow-history-table";
import {
  getActiveWorkflow,
  getOrchestratorStatus,
  subscribeToOrchestratorUpdates,
} from "@/services/orchestrator.service";
import { listWorkflows } from "@/services/workflow.service";
import type { OrchestratorStatus, Workflow, WorkflowStage } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function OrchestratorPage() {
  const [status, setStatus] = useState<OrchestratorStatus | null>(null);
  const [activeWorkflow, setActiveWorkflow] = useState<Workflow | null>(null);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedStage, setSelectedStage] = useState<WorkflowStage | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [orchStatus, activeWf, wfList] = await Promise.all([
        getOrchestratorStatus(),
        getActiveWorkflow(),
        listWorkflows({ status: statusFilter, search }),
      ]);
      setStatus(orchStatus);
      setActiveWorkflow(activeWf);
      setWorkflows(wfList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToOrchestratorUpdates((updated) => {
      setActiveWorkflow(updated);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title="Central Agent Orchestrator"
        description="Coordinate specialized AI agents across the 9-stage investigation, fix, and verification pipeline."
        actions={
          <>
            {status && <AgentStatusBadge status={`Orchestrator: ${status.status}`} />}
            <Button variant="primary" onClick={loadData} disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} />
              Refresh
            </Button>
          </>
        }
      />

      {status && (
        <div className={styles.grid4}>
          <StatCard label="Total Workflows" value={status.totalWorkflows} icon={<WorkflowIcon size={18} />} />
          <StatCard label="Active Workflows" value={status.activeWorkflows} icon={<Activity size={18} />} />
          <StatCard label="Completed" value={status.completedWorkflows} icon={<CheckCircle2 size={18} />} />
          <StatCard label="Failed" value={status.failedWorkflows} icon={<XCircle size={18} />} />
        </div>
      )}

      {!activeWorkflow ? (
        <EmptyState
          icon={<WorkflowIcon size={28} />}
          title="No active workflow"
          description="All workflows are currently idle. Start a bug investigation or fix generation to trigger the orchestrator."
        />
      ) : (
        <div className={styles.card} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
                {activeWorkflow.id} · {activeWorkflow.repositoryName} · {activeWorkflow.investigationRef}
              </div>
              <h2 style={{ margin: "4px 0 0 0", fontSize: 17 }}>
                Current Stage: {activeWorkflow.currentStage}
              </h2>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <AgentStatusBadge status={activeWorkflow.status} />
              <Link href={`/agents/workflows/${activeWorkflow.id}`}>
                <Button variant="secondary">
                  View Workflow
                  <ArrowRight size={14} />
                </Button>
              </Link>
            </div>
          </div>

          <ProgressBar value={activeWorkflow.progress} />

          <WorkflowPipeline
            stages={activeWorkflow.stages}
            selectedStageId={selectedStage?.id}
            onSelectStage={setSelectedStage}
          />

          {selectedStage && (
            <div
              style={{
                padding: 14,
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-sidebar)",
                border: "1px solid var(--border)",
                fontSize: 13,
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                Stage {selectedStage.order}: {selectedStage.name} ({selectedStage.assignedAgentName})
              </div>
              <div style={{ color: "var(--text-secondary)" }}>
                {selectedStage.outputSummary || selectedStage.inputSummary || "Waiting to start."}
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className={styles.toolbar}>
          <h2 style={{ margin: 0, fontSize: 16 }}>Workflow History</h2>
          <div className={styles.filterGroup}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search workflow ID, repo, or issue..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                background: "var(--bg-input)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                padding: "6px 12px",
                minWidth: 220,
              }}
            />
            {["all", "running", "completed", "failed"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`${styles.filterPill} ${statusFilter === st ? styles.filterPillActive : ""}`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <WorkflowHistoryTable workflows={workflows} />
      </div>
    </div>
  );
}
