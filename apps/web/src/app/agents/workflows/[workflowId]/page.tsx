"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ChevronDown, ChevronRight, Workflow as WorkflowIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/common/ProgressBar";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { AgentStatusBadge } from "@/components/agents/agent-status-badge";
import { getWorkflowById, subscribeToWorkflowUpdates } from "@/services/workflow.service";
import type { Workflow } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function WorkflowDetailsPage() {
  const params = useParams<{ workflowId: string }>();
  const workflowId = params?.workflowId ?? "";

  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [logLevelFilter, setLogLevelFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getWorkflowById(workflowId)
      .then((data) => {
        if (!cancelled) setWorkflow(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const unsub = subscribeToWorkflowUpdates(workflowId, (updated) => {
      if (!cancelled) setWorkflow(updated);
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [workflowId]);

  if (loading) {
    return <div style={{ padding: 40, color: "var(--text-secondary)" }}>Loading workflow details...</div>;
  }

  if (!workflow) {
    return (
      <EmptyState
        icon={<WorkflowIcon size={28} />}
        title="Workflow not found"
        description={`No workflow found with ID "${workflowId}".`}
      />
    );
  }

  const filteredLogs = workflow.logs.filter(
    (l) => logLevelFilter === "all" || l.level === logLevelFilter
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title={`Workflow ${workflow.id}`}
        description={`${workflow.repositoryName} · ${workflow.investigationRef} · Started ${new Date(
          workflow.startedAt
        ).toLocaleString()}`}
        actions={
          <>
            <AgentStatusBadge status={workflow.status} />
            <Link href="/agents/orchestrator">
              <Button variant="secondary">
                <ArrowLeft size={14} />
                Back to Orchestrator
              </Button>
            </Link>
          </>
        }
      />

      <div className={styles.card}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontWeight: 600 }}>Overall Progress</span>
          <span>{workflow.progress}%</span>
        </div>
        <ProgressBar value={workflow.progress} />
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Stage Details (9 Stages)</h2>
        <div className={styles.stageList}>
          {workflow.stages.map((stage) => {
            const isOpen = !!expandedStages[stage.id];
            return (
              <div
                key={stage.id}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-elevated)",
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedStages((prev) => ({ ...prev, [stage.id]: !prev[stage.id] }))
                  }
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    background: "transparent",
                    border: "none",
                    textAlign: "left",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>
                      {stage.order}. {stage.name}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      ({stage.assignedAgentName})
                    </span>
                  </div>
                  <AgentStatusBadge status={stage.status} />
                </button>

                {isOpen && (
                  <div
                    style={{
                      padding: "0 14px 12px 36px",
                      fontSize: 12.5,
                      color: "var(--text-secondary)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <div>Input: {stage.inputSummary || "—"}</div>
                    <div>Output: {stage.outputSummary || "—"}</div>
                    {stage.errorMessage && (
                      <div style={{ color: "var(--accent-blush)" }}>Error: {stage.errorMessage}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {workflow.result && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Final Workflow Result</h2>
          <p style={{ margin: "0 0 8px 0", fontSize: 13.5 }}>{workflow.result.summary}</p>
          <div style={{ fontSize: 12.5, color: "var(--accent-sage)" }}>
            {workflow.result.verificationResult}
          </div>
        </div>
      )}

      <div className={styles.card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 className={styles.cardTitle} style={{ margin: 0 }}>
            Workflow Logs
          </h2>
          <div className={styles.filterGroup}>
            {["all", "info", "success", "warn", "error"].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLogLevelFilter(lvl)}
                className={`${styles.filterPill} ${logLevelFilter === lvl ? styles.filterPillActive : ""}`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
            No workflow logs match the selected filter.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontFamily: "var(--font-mono)", fontSize: 12 }}>
            {filteredLogs.map((log) => (
              <div key={log.id} style={{ color: "var(--text-secondary)" }}>
                <span style={{ color: "var(--text-muted)", marginRight: 8 }}>
                  [{new Date(log.timestamp).toLocaleTimeString()}]
                </span>
                <span style={{ color: "var(--accent-mist)", marginRight: 8 }}>
                  [{log.agentName}]
                </span>
                {log.message}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
