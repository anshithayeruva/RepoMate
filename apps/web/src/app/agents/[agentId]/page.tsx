"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bot, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/common/StatCard";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { AgentStatusBadge } from "@/components/agents/agent-status-badge";
import {
  getAgentById,
  listAgentActivities,
  listAgentExecutions,
} from "@/services/agent.service";
import type { Agent, AgentActivity, AgentExecution } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function AgentDetailsPage() {
  const params = useParams<{ agentId: string }>();
  const agentId = params?.agentId ?? "";

  const [agent, setAgent] = useState<Agent | null>(null);
  const [executions, setExecutions] = useState<AgentExecution[]>([]);
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [selectedExec, setSelectedExec] = useState<AgentExecution | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [agentData, execData, actData] = await Promise.all([
        getAgentById(agentId),
        listAgentExecutions(agentId),
        listAgentActivities(agentId),
      ]);
      setAgent(agentData);
      setExecutions(execData);
      setActivities(actData);
      if (execData[0]) setSelectedExec(execData[0]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (agentId) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentId]);

  if (loading) {
    return <div style={{ padding: 40, color: "var(--text-secondary)" }}>Loading agent details...</div>;
  }

  if (!agent) {
    return (
      <EmptyState
        icon={<Bot size={28} />}
        title="Agent not found"
        description={`No agent found with ID "${agentId}".`}
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title={agent.name}
        description={agent.description}
        actions={
          <>
            <AgentStatusBadge status={agent.status} />
            <Link href="/agents">
              <Button variant="secondary">
                <ArrowLeft size={14} />
                Back to Agents
              </Button>
            </Link>
            <Button variant="primary" onClick={loadData}>
              <RefreshCw size={14} />
              Refresh
            </Button>
          </>
        }
      />

      <div className={styles.grid4}>
        <StatCard label="Completed Tasks" value={agent.completedTaskCount} icon={<Bot size={18} />} />
        <StatCard label="Failed Tasks" value={agent.failedTaskCount} icon={<Bot size={18} />} />
        <StatCard
          label="Avg Duration"
          value={agent.avgDurationMs ? `${(agent.avgDurationMs / 1000).toFixed(1)}s` : "—"}
          icon={<Bot size={18} />}
        />
        <StatCard
          label="Last Execution"
          value={agent.lastExecutionAt ? new Date(agent.lastExecutionAt).toLocaleTimeString() : "Never"}
          icon={<Bot size={18} />}
        />
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Responsibilities</h2>
        <ul style={{ margin: 0, paddingLeft: 18, color: "var(--text-secondary)", fontSize: 13.5 }}>
          {agent.responsibilities.map((r, i) => (
            <li key={i} style={{ marginBottom: 6 }}>
              {r}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.tableCard}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", fontWeight: 600 }}>
          Execution History
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Execution ID</th>
                <th>Workflow</th>
                <th>Task</th>
                <th>Status</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              {executions.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                    No execution history recorded yet.
                  </td>
                </tr>
              ) : (
                executions.map((ex) => (
                  <tr
                    key={ex.id}
                    onClick={() => setSelectedExec(ex)}
                    className={`${styles.tableRow} ${
                      selectedExec?.id === ex.id ? styles.tableRowSelected : ""
                    }`}
                  >
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>{ex.id}</td>
                    <td>
                      <Link
                        href={`/agents/workflows/${ex.workflowId}`}
                        style={{ color: "var(--accent-mist)", fontFamily: "var(--font-mono)", fontSize: 12 }}
                      >
                        {ex.workflowId}
                      </Link>
                    </td>
                    <td>{ex.taskDescription}</td>
                    <td>
                      <AgentStatusBadge status={ex.status} />
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)" }}>
                      {ex.durationMs ? `${(ex.durationMs / 1000).toFixed(1)}s` : "Running"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedExec && (
        <div className={styles.grid2}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Execution Input</h2>
            <pre className={styles.codeBlock}>
              {JSON.stringify(selectedExec.inputSummary ?? {}, null, 2)}
            </pre>
          </div>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Execution Output</h2>
            <pre className={styles.codeBlock}>
              {JSON.stringify(selectedExec.outputSummary ?? {}, null, 2)}
            </pre>
          </div>
        </div>
      )}

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Activity Logs</h2>
        {activities.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
            No activity logs for this agent.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {activities.map((act) => (
              <div
                key={act.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  background: "var(--bg-elevated)",
                  borderRadius: "var(--radius-sm)",
                  fontSize: 13,
                }}
              >
                <span>{act.message}</span>
                <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                  {new Date(act.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
