"use client";

import React from "react";
import { Terminal } from "lucide-react";
import type { TestExecutionLog } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";
import diffStyles from "./fixes-testing.module.css";

interface TestLogViewerProps {
  logs: TestExecutionLog[];
}

export function TestLogViewer({ logs }: TestLogViewerProps) {
  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>
        <Terminal size={16} color="var(--accent-mist)" />
        Execution Logs
      </h2>

      {logs.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          No execution logs yet. Run tests against the backend to stream logs.
        </p>
      ) : (
        <div className={diffStyles.logViewer}>
          {logs.map((log) => (
            <div
              key={log.id}
              style={{
                color:
                  log.level === "error"
                    ? "var(--accent-blush)"
                    : log.level === "success"
                    ? "var(--accent-mist)"
                    : log.level === "warn"
                    ? "var(--accent-amber)"
                    : "var(--text-secondary)",
              }}
            >
              <span style={{ color: "var(--text-muted)", marginRight: 8 }}>
                [{new Date(log.timestamp).toLocaleTimeString()}]
              </span>
              {log.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
