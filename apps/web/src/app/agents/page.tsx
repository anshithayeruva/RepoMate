"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Bot, CheckCircle2, RefreshCw, Workflow, XCircle } from "lucide-react";
import { AgentCard } from "@/components/agents/agent-card";
import { AgentStatusBadge } from "@/components/agents/agent-status-badge";
import { ExpandableSection } from "@/components/common/ExpandableSection";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { LoadingState } from "@/components/common/StateFeedback";
import { Button } from "@/components/ui/Button";
import { listAgentActivities, listAgents } from "@/services/agent.service";
import { getOrchestratorStatus } from "@/services/orchestrator.service";
import type { Agent, AgentActivity, OrchestratorStatus } from "@/types";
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
    void loadData();
  }, []);

  const activeCount = agents.filter((a) => a.status === "working").length;
  const idleCount = agents.filter((a) => a.status === "idle" || a.status === "completed").length;
  const failedCount = agents.filter((a) => a.status === "failed").length;

  return (
    <div className="pageContainer">
      <PageHeader
        eyebrow="Intelligence"
        title="AI Agents"
        description="RepoMate's nine specialized engineering agents. Select any agent to inspect its current task and execution history."
        actions={
          <>
            {orchestrator && <AgentStatusBadge status={`Orchestrator: ${orchestrator.status}`} />}
            <Link href="/agents/orchestrator">
              <Button variant="secondary">
                <Workflow size={14} />
                Open Orchestrator
              </Button>
            </Link>
            <Button variant="primary" onClick={() => void loadData()} disabled={loading}>
              <RefreshCw size={14} className={loading ? "spin" : ""} />
              Refresh
            </Button>
          </>
        }
      />

      <div className="statsGrid">
        <StatCard label="Total Agents" value={agents.length} icon={<Bot size={16} />} />
        <StatCard label="Working" value={activeCount} icon={<Activity size={16} />} />
        <StatCard label="Ready / Idle" value={idleCount} icon={<CheckCircle2 size={16} />} />
        <StatCard
          label="Failed"
          value={failedCount}
          metaTone={failedCount > 0 ? "warning" : "default"}
          icon={<XCircle size={16} />}
        />
      </div>

      {loading && agents.length === 0 ? (
        <LoadingState message="Loading specialized agents..." />
      ) : (
        <div className={agentStyles.agentGrid}>
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}

      <div id="activity">
        <ExpandableSection
          title="Recent Agent Activity"
          meta={`${activities.length} events`}
          defaultOpen={false}
        >
          {activities.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
              No recent agent activity recorded.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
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
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
                      {act.agentName}
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                      {act.message}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {act.workflowId && (
                      <Link
                        href={`/agents/workflows/${act.workflowId}`}
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: 12,
                          color: "var(--accent-secondary)",
                        }}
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
          )}
        </ExpandableSection>
      </div>
    </div>
  );
}
