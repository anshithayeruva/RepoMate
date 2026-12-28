"use client";

import React from "react";
import type { TestResult } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

interface TestResultTableProps {
  results: TestResult[];
  selectedResultId?: string;
  onSelectResult: (result: TestResult) => void;
}

export function TestResultTable({
  results,
  selectedResultId,
  onSelectResult,
}: TestResultTableProps) {
  const getStatusClass = (status: TestResult["status"]) => {
    switch (status) {
      case "passed":
        return styles.badgeCompleted;
      case "failed":
        return styles.badgeFailed;
      case "running":
        return styles.badgeInProgress;
      case "skipped":
        return styles.badgeWarning;
      default:
        return styles.badgePending;
    }
  };

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Test Name</th>
              <th>Status</th>
              <th>Duration</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {results.map((res) => (
              <tr
                key={res.id}
                onClick={() => onSelectResult(res)}
                className={`${styles.tableRow} ${
                  selectedResultId === res.id ? styles.tableRowSelected : ""
                }`}
              >
                <td style={{ fontWeight: 500 }}>{res.name}</td>
                <td>
                  <span className={`${styles.badge} ${getStatusClass(res.status)}`}>
                    {res.status}
                  </span>
                </td>
                <td style={{ color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                  {res.durationMs}ms
                </td>
                <td style={{ color: "var(--text-secondary)" }}>
                  {res.errorMessage ? res.errorMessage : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
