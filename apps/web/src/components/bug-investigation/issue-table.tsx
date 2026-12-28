"use client";

import React from "react";
import type { GitHubIssue } from "@/types";
import styles from "./bug-investigation.module.css";

interface IssueTableProps {
  issues: GitHubIssue[];
  selectedIssueId?: string;
  onSelectIssue: (issue: GitHubIssue) => void;
}

function getPriorityClass(priority: GitHubIssue["priority"]) {
  switch (priority) {
    case "critical":
      return styles.badgeCritical;
    case "high":
      return styles.badgeHigh;
    case "medium":
      return styles.badgeMedium;
    case "low":
      return styles.badgeLow;
  }
}

function getStatusClass(status: GitHubIssue["status"]) {
  switch (status) {
    case "investigated":
      return styles.badgeCompleted;
    case "in_progress":
      return styles.badgeInProgress;
    case "open":
      return styles.badgeWarning;
    case "closed":
      return styles.badgeNeutral;
  }
}

function getInvestigationClass(status: GitHubIssue["investigationStatus"]) {
  switch (status) {
    case "completed":
      return styles.badgeCompleted;
    case "in_progress":
      return styles.badgeInProgress;
    case "failed":
      return styles.badgeFailed;
    default:
      return styles.badgeNeutral;
  }
}

export function IssueTable({
  issues,
  selectedIssueId,
  onSelectIssue,
}: IssueTableProps) {
  return (
    <div className={styles.tableCard}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Issue</th>
              <th>Repository</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Created</th>
              <th>Investigation</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue) => (
              <tr
                key={issue.id}
                onClick={() => onSelectIssue(issue)}
                className={`${styles.tableRow} ${
                  selectedIssueId === issue.id ? styles.tableRowSelected : ""
                }`}
              >
                <td>
                  <span className={styles.issueNumber}>#{issue.number}</span>
                </td>
                <td>
                  <span className={styles.issueTitle}>{issue.title}</span>
                  <div className={styles.labelList}>
                    {issue.labels.map((label) => (
                      <span key={label} className={styles.labelChip}>
                        {label}
                      </span>
                    ))}
                  </div>
                </td>
                <td style={{ color: "var(--text-secondary)" }}>
                  {issue.repositoryName}
                </td>
                <td>
                  <span className={`${styles.badge} ${getPriorityClass(issue.priority)}`}>
                    {issue.priority}
                  </span>
                </td>
                <td>
                  <span className={`${styles.badge} ${getStatusClass(issue.status)}`}>
                    {issue.status.replace("_", " ")}
                  </span>
                </td>
                <td style={{ color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                  {new Date(issue.createdAt).toLocaleDateString()}
                </td>
                <td>
                  <span
                    className={`${styles.badge} ${getInvestigationClass(
                      issue.investigationStatus
                    )}`}
                  >
                    {issue.investigationStatus.replace("_", " ")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
