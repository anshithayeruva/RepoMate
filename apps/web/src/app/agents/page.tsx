"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Bot, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/common/StatCard";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { AgentCard } from "@/components/agents/agent-card";
import { AgentStatusBadge } from "@/components/agents/agent-status-badge";
import { listAgentActivities, listAgents } from "@/services/agent.service";
import { getOrchestratorStatus } from "@/services/orchestrator.service";
import type { Agent, AgentActivity, OrchestratorStatus } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";
import agentStyles from "@/components/agents/agents.module.css";

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [orchestrator, setOrchestrator] = useState<OrchestratorStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [agentsData, actData, orchData] = await Promise.all([
        listAgents(),
        listAgentActivities(),
        getOrchestratorStatus(),
      ]);
      setAgents(agentsData);
      setActivities(actData);
      setOrchestrator(orchData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeCount = agents.filter((a) => a.status === "working").length;
  const idleCount = agents.filter((a) => a.status === "idle" || a.status === "completed").length;
  const failedCount = agents.filter((a) => a.status === "failed").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title="AI Agents"
        description="Monitor and explore RepoMate's specialized AI agents."
        actions={
          <>
            {orchestrator && <AgentStatusBadge status={`Orchestrator: ${orchestrator.status}`} />}
            <Link href="/agents/orchestrator">
              <Button variant="secondary">Open Orchestrator</Button>
            </Link>
            <Button variant="primary" onClick={loadData} disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} />
              Refresh
            </Button>
          </>
        }
      />

      <div className={styles.grid4}>
        <StatCard label="Total Agents" value={agents.length} icon={<Bot size={18} />} />
        <StatCard label="Active Agents" value={activeCount} icon={<Activity size={18} />} />
        <StatCard label="Idle / Ready" value={idleCount} icon={<CheckCircle2 size={18} />} />
        <StatCard label="Failed Agents" value={failedCount} icon={<XCircle size={18} />} />
      </div>

      <div className={agentStyles.agentGrid}>
        {agents.map((agent) => (
          <AgentCard key={agent.id} agent={agent} />
        ))}
      </div>

      <div id="activity" className={styles.card}>
        <h2 className={styles.cardTitle}>
          <Activity size={16} color="var(--accent-mist)" />
          Recent Agent Activity
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {activities.map((act) => (
            <div
              key={act.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{act.agentName}</div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{act.message}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {act.workflowId && (
                  <Link
                    href={`/agents/workflows/${act.workflowId}`}
                    style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--accent-mist)" }}
                  >
                    {act.workflowId}
                  </Link>
                )}
                <AgentStatusBadge status={act.status} />
                <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                  {new Date(act.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
