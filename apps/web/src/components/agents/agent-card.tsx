"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  Bug,
  CheckCircle2,
  Code2,
  FolderGit2,
  FlaskConical,
  Network,
  Play,
  Wrench,
} from "lucide-react";
import { AgentStatusBadge } from "./agent-status-badge";
import type { Agent } from "@/types";
import agentStyles from "./agents.module.css";

interface AgentCardProps {
  agent: Agent;
}

function getAgentIcon(agentId: string) {
  switch (agentId) {
    case "repository-agent":
      return <FolderGit2 size={18} color="var(--accent-mist)" />;
    case "code-analysis-agent":
      return <Code2 size={18} color="var(--accent-mist)" />;
    case "bug-investigation-agent":
      return <Bug size={18} color="var(--accent-amber)" />;
    case "root-cause-agent":
      return <Activity size={18} color="var(--accent-blush)" />;
    case "impact-analysis-agent":
      return <Network size={18} color="var(--accent-mist)" />;
    case "fix-generation-agent":
      return <Wrench size={18} color="var(--accent-mist-light)" />;
    case "test-generation-agent":
      return <FlaskConical size={18} color="var(--accent-mist)" />;
    case "test-execution-agent":
      return <Play size={18} color="var(--accent-mist)" />;
    case "verification-agent":
      return <CheckCircle2 size={18} color="var(--accent-mist-light)" />;
    default:
      return <Bot size={18} color="var(--accent-mist)" />;
  }
}

export function AgentCard({ agent }: AgentCardProps) {
  const router = useRouter();

  return (
    <div
      className={agentStyles.agentCard}
      role="button"
      tabIndex={0}
      onClick={() => router.push(`/agents/${agent.id}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(`/agents/${agent.id}`);
        }
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {getAgentIcon(agent.id)}
          <span style={{ fontSize: 14.5, fontWeight: 600, color: "var(--text-primary)" }}>
            {agent.name}
          </span>
        </div>
        <AgentStatusBadge status={agent.status} />
      </div>

      <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
        {agent.description}
      </p>

      {agent.currentTask && (
        <div
          style={{
            fontSize: 12,
            padding: "6px 10px",
            borderRadius: "var(--radius-xs)",
            background: "var(--bg-sidebar)",
            border: "1px solid var(--border)",
            color: "var(--accent-mist)",
          }}
        >
          Current: {agent.currentTask}
        </div>
      )}

      <div
        style={{
          marginTop: "auto",
          paddingTop: 10,
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 12,
          color: "var(--text-muted)",
        }}
      >
        <span>Completed: {agent.completedTaskCount}</span>
        <span>
          {agent.lastExecutionAt
            ? new Date(agent.lastExecutionAt).toLocaleTimeString()
            : "Never"}
        </span>
      </div>
    </div>
  );
}
