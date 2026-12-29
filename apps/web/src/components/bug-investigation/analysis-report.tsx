"use client";

import React from "react";
import { AlertCircle, CheckCircle2, FileText, Sparkles } from "lucide-react";
import type { BugAnalysisReport } from "@/types";
import { CodeEvidencePanel } from "./code-evidence-panel";
import styles from "./bug-investigation.module.css";

interface AnalysisReportProps {
  report: BugAnalysisReport;
}

export function AnalysisReport({ report }: AnalysisReportProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className={styles.card}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <h2 className={styles.cardTitle} style={{ margin: 0 }}>
            <FileText size={16} color="var(--accent-mist)" />
            Structured AI Analysis Report
          </h2>
          <span className={`${styles.badge} ${styles.badgeCompleted}`}>
            Confidence: {report.confidenceLevel}%
          </span>
        </div>

        <p style={{ margin: "0 0 16px 0", fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.6 }}>
          {report.problemSummary}
        </p>

        <div className={styles.grid2}>
          <div>
            <h3 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
              Observed Symptoms (Evidence-Backed)
            </h3>
            <ul style={{ margin: 0, paddingLeft: 18, color: "var(--text-secondary)", fontSize: 13 }}>
              {report.observedSymptoms.map((sym, i) => (
                <li key={i} style={{ marginBottom: 6 }}>
                  {sym}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
              Technical Observations
            </h3>
            <ul style={{ margin: 0, paddingLeft: 18, color: "var(--text-secondary)", fontSize: 13 }}>
              {report.technicalObservations.map((obs, i) => (
                <li key={i} style={{ marginBottom: 6 }}>
                  {obs}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <h3 style={{ fontSize: 13, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
            Relevant Source Files
          </h3>
          <div className={styles.labelList}>
            {report.relevantFiles.map((file) => (
              <span key={file} className={styles.labelChip} style={{ fontFamily: "var(--font-mono)" }}>
                {file}
              </span>
            ))}
          </div>
        </div>
      </div>

      <CodeEvidencePanel evidence={report.codeEvidence} />

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>
          <Sparkles size={16} color="var(--accent-mist)" />
          AI Hypotheses (Requires Verification)
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {report.aiHypotheses.map((hyp) => (
            <div
              key={hyp.id}
              style={{
                padding: 12,
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                  {hyp.likelihood === "high" ? (
                    <CheckCircle2 size={14} color="var(--accent-mist)" />
                  ) : (
                    <AlertCircle size={14} color="var(--accent-amber)" />
                  )}
                  {hyp.title}
                </span>
                <span
                  className={`${styles.badge} ${
                    hyp.likelihood === "high"
                      ? styles.badgeCompleted
                      : hyp.likelihood === "medium"
                      ? styles.badgeWarning
                      : styles.badgeNeutral
                  }`}
                >
                  {hyp.likelihood} likelihood
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-secondary)" }}>
                {hyp.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
