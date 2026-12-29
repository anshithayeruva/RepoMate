"use client";

import React from "react";
import { AlertTriangle, FileCode2, GitCommit } from "lucide-react";
import type { RootCauseReport } from "@/types";
import { CodeEvidencePanel } from "./code-evidence-panel";
import styles from "./bug-investigation.module.css";

interface RootCauseCardProps {
  report: RootCauseReport;
}

export function RootCauseCard({ report }: RootCauseCardProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className={styles.flowGrid}>
        <div className={styles.flowStep}>
          <span className={styles.flowStepLabel}>1. Reported Issue</span>
          <span style={{ fontSize: 13, color: "var(--text-primary)" }}>
            {report.flow.reportedIssue}
          </span>
        </div>
        <div className={styles.flowStep}>
          <span className={styles.flowStepLabel}>2. Symptoms</span>
          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            {report.flow.symptoms.join(" • ")}
          </span>
        </div>
        <div className={styles.flowStep}>
          <span className={styles.flowStepLabel}>3. Relevant Code</span>
          <span
            style={{
              fontSize: 12.5,
              fontFamily: "var(--font-mono)",
              color: "var(--accent-mist)",
            }}
          >
            {report.flow.relevantCode}
          </span>
        </div>
        <div className={styles.flowStep} style={{ borderColor: "rgba(199, 126, 136, 0.4)" }}>
          <span className={styles.flowStepLabel} style={{ color: "var(--accent-blush)" }}>
            4. Root Cause
          </span>
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
            {report.flow.rootCause}
          </span>
        </div>
      </div>

      <div className={styles.card}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <h2 className={styles.cardTitle} style={{ margin: 0 }}>
            <AlertTriangle size={16} color="var(--accent-amber)" />
            {report.summary}
          </h2>
          <span className={`${styles.badge} ${styles.badgeCompleted}`}>
            Confidence: {report.confidenceLevel}%
          </span>
        </div>

        <p style={{ margin: "0 0 16px 0", fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.6 }}>
          {report.explanation}
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            padding: 12,
            borderRadius: "var(--radius-sm)",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
            <FileCode2 size={14} color="var(--accent-mist)" />
            <span style={{ color: "var(--text-muted)" }}>Primary File:</span>
            <span style={{ fontFamily: "var(--font-mono)" }}>{report.primaryFile}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
            <GitCommit size={14} color="var(--accent-sage)" />
            <span style={{ color: "var(--text-muted)" }}>Function:</span>
            <span style={{ fontFamily: "var(--font-mono)" }}>{report.primaryFunction}()</span>
          </div>
        </div>

        <div className={styles.grid2}>
          <div>
            <h3 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
              How the Problem Occurs
            </h3>
            <pre
              style={{
                margin: 0,
                whiteSpace: "pre-wrap",
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                color: "var(--text-secondary)",
                lineHeight: 1.6,
              }}
            >
              {report.howItOccurs}
            </pre>
          </div>
          <div>
            <h3 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
              Triggering Conditions
            </h3>
            <ul style={{ margin: 0, paddingLeft: 18, color: "var(--text-secondary)", fontSize: 13 }}>
              {report.triggeringConditions.map((cond, i) => (
                <li key={i} style={{ marginBottom: 6 }}>
                  {cond}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <CodeEvidencePanel evidence={report.evidence} title="Root Cause Code Evidence" />
    </div>
  );
}
