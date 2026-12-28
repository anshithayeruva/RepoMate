"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Play, Terminal, User, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { GitHubIssue } from "@/types";
import styles from "./bug-investigation.module.css";

interface IssueDetailPanelProps {
  issue: GitHubIssue | null;
  onClose: () => void;
}

export function IssueDetailPanel({ issue, onClose }: IssueDetailPanelProps) {
  if (!issue) return null;

  return (
    <div className={styles.drawerBackdrop} onClick={onClose}>
      <aside
        className={styles.drawer}
        onClick={(e) => e.stopPropagation()}
        aria-label="Issue details"
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <span className={styles.issueNumber}>
              {issue.repositoryName} · #{issue.number}
            </span>
            <h2 style={{ margin: "6px 0 0 0", fontSize: 18, lineHeight: 1.35 }}>
              {issue.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close issue details"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--text-secondary)",
              padding: 4,
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.labelList}>
          {issue.labels.map((label) => (
            <span key={label} className={styles.labelChip}>
              {label}
            </span>
          ))}
        </div>

        <div>
          <h3 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
            Description
          </h3>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.6 }}>
            {issue.description}
          </p>
        </div>

        <div>
          <h3 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
            Assignees
          </h3>
          {issue.assignees.length === 0 ? (
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Unassigned</span>
          ) : (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {issue.assignees.map((assignee) => (
                <span key={assignee} className={styles.labelChip}>
                  <User size={11} style={{ marginRight: 4, verticalAlign: "middle" }} />
                  {assignee}
                </span>
              ))}
            </div>
          )}
        </div>

        {issue.errorLogs && (
          <div>
            <h3
              style={{
                fontSize: 13,
                color: "var(--text-muted)",
                margin: "0 0 8px 0",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Terminal size={13} />
              Error Logs / Stack Trace
            </h3>
            <pre className={styles.codeBlock}>{issue.errorLogs}</pre>
          </div>
        )}

        <div
          style={{
            marginTop: "auto",
            paddingTop: 16,
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <a
            href={issue.githubUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              color: "var(--accent-mist)",
            }}
          >
            <ExternalLink size={14} />
            View on GitHub
          </a>

          <Link href={`/bug-investigation/analysis/${issue.id}`}>
            <Button variant="primary">
              <Play size={14} />
              Start Investigation
            </Button>
          </Link>
        </div>
      </aside>
    </div>
  );
}
