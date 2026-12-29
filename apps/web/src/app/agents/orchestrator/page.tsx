"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Workflow as WorkflowIcon,
  XCircle,
} from "lucide-react";
import { AgentStatusBadge } from "@/components/agents/agent-status-badge";
import { WorkflowHistoryTable } from "@/components/agents/workflow-history-table";
import { WorkflowPipeline } from "@/components/agents/workflow-pipeline";
import { PageHeader } from "@/components/common/PageHeader";
import { ProgressBar } from "@/components/common/ProgressBar";
import { StatCard } from "@/components/common/StatCard";
import { LoadingState } from "@/components/common/StateFeedback";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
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
    void loadData();
    const unsub = subscribeToOrchestratorUpdates((updated) => {
      setActiveWorkflow(updated);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  return (
    <div className="pageContainer">
      <PageHeader
        eyebrow="Intelligence"
        title="Orchestrator"
        description="Track how RepoMate coordinates its nine-stage workflow from repository context through final verification."
        actions={
          <>
            {status && <AgentStatusBadge status={`Orchestrator: ${status.status}`} />}
            <Button variant="primary" onClick={() => void loadData()} disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} />
              Refresh
            </Button>
          </>
        }
      />

      {status && (
        <div className="statsGrid">
          <StatCard label="Total Workflows" value={status.totalWorkflows} icon={<WorkflowIcon size={16} />} />
          <StatCard label="Active" value={status.activeWorkflows} icon={<Activity size={16} />} />
          <StatCard label="Completed" value={status.completedWorkflows} icon={<CheckCircle2 size={16} />} />
          <StatCard
            label="Failed"
            value={status.failedWorkflows}
            metaTone={status.failedWorkflows > 0 ? "warning" : "default"}
            icon={<XCircle size={16} />}
          />
        </div>
      )}

      {loading && !activeWorkflow ? (
        <LoadingState message="Loading orchestrator state..." />
      ) : !activeWorkflow ? (
        <EmptyState
          icon={<WorkflowIcon size={24} />}
          title="No active workflow"
          description="All workflows are currently idle. Start a bug investigation or fix generation to trigger the orchestrator."
        />
      ) : (
        <Card padded>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
                  {activeWorkflow.id} · {activeWorkflow.repositoryName} · {activeWorkflow.investigationRef}
                </div>
                <h2 style={{ margin: "4px 0 0", fontSize: 17, color: "var(--text-primary)" }}>
                  Current Stage: {activeWorkflow.currentStage}
                </h2>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <AgentStatusBadge status={activeWorkflow.status} />
                <Link href={`/agents/workflows/${activeWorkflow.id}`}>
                  <Button variant="secondary" size="sm">
                    View Details
                    <ArrowRight size={13} />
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
                <div style={{ fontWeight: 600, marginBottom: 4, color: "var(--text-primary)" }}>
                  Stage {selectedStage.order}: {selectedStage.name} ({selectedStage.assignedAgentName})
                </div>
                <div style={{ color: "var(--text-secondary)" }}>
                  {selectedStage.outputSummary || selectedStage.inputSummary || "Waiting to start."}
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Workflow History" subtitle="Inspect completed and past orchestration runs" />
        <div className={styles.toolbar} style={{ padding: "12px 16px", marginBottom: 0, borderBottom: "1px solid var(--border-subtle)" }}>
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
              maxWidth: 340,
            }}
          />
          <div className={styles.filterGroup}>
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
        <div style={{ padding: "4px 0" }}>
          <WorkflowHistoryTable workflows={workflows} />
        </div>
      </Card>
    </div>
  );
}
