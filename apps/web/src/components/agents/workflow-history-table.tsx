"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AgentStatusBadge } from "./agent-status-badge";
import type { Workflow } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

interface WorkflowHistoryTableProps {
  workflows: Workflow[];
}

export function WorkflowHistoryTable({ workflows }: WorkflowHistoryTableProps) {
  return (
    <div className={styles.tableCard}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Workflow ID</th>
              <th>Repository</th>
              <th>Investigation</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Started</th>
              <th>Duration</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {workflows.map((wf) => (
              <tr key={wf.id} className={styles.tableRow}>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>{wf.id}</td>
                <td>{wf.repositoryName}</td>
                <td style={{ color: "var(--text-secondary)" }}>{wf.investigationRef}</td>
                <td>
                  <AgentStatusBadge status={wf.status} />
                </td>
                <td>{wf.progress}%</td>
                <td style={{ color: "var(--text-secondary)" }}>
                  {new Date(wf.startedAt).toLocaleString()}
                </td>
                <td style={{ fontFamily: "var(--font-mono)", color: "var(--text-secondary)" }}>
                  {wf.durationMs ? `${(wf.durationMs / 1000).toFixed(1)}s` : "Running"}
                </td>
                <td>
                  <Link
                    href={`/agents/workflows/${wf.id}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      color: "var(--accent-mist)",
                      fontSize: 12.5,
                      fontWeight: 500,
                    }}
                  >
                    View Details
                    <ArrowRight size={13} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
