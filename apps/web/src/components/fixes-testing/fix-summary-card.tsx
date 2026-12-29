"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCode2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { ProposedFix } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

interface FixSummaryCardProps {
  fix: ProposedFix;
}

export function FixSummaryCard({ fix }: FixSummaryCardProps) {
  return (
    <div className={styles.card}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <h2 className={styles.cardTitle} style={{ margin: 0 }}>
          <Sparkles size={16} color="var(--accent-mist)" />
          {fix.title}
        </h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className={`${styles.badge} ${styles.badgeCompleted}`}>
            Confidence: {fix.confidenceLevel}%
          </span>
          <span className={`${styles.badge} ${styles.badgeWarning}`}>
            Proposal ({fix.approval.status})
          </span>
        </div>
      </div>

      <p style={{ margin: "0 0 12px 0", fontSize: 13.5, color: "var(--text-primary)" }}>
        {fix.summary}
      </p>
      <p style={{ margin: "0 0 16px 0", fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
        {fix.explanation}
      </p>

      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 12.5, color: "var(--text-muted)", margin: "0 0 8px 0" }}>
          Files Proposed for Modification
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {fix.files.map((file) => (
            <div
              key={file.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 12px",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FileCode2 size={14} color="var(--accent-mist)" />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>
                  {file.filePath}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, fontSize: 12 }}>
                <span style={{ color: "var(--accent-mist-light)" }}>+{file.diff.additions}</span>
                <span style={{ color: "var(--accent-blush)" }}>-{file.diff.deletions}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingTop: 12,
          borderTop: "1px solid var(--border)",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6 }}>
          <CheckCircle2 size={13} color="var(--accent-sage)" />
          Proposal only — repository files are not modified until explicitly approved.
        </span>

        <Link href={`/fixes-testing/code-changes?fixId=${fix.id}`}>
          <Button variant="primary">
            Continue to Code Changes
            <ArrowRight size={14} />
          </Button>
        </Link>
      </div>
    </div>
  );
}
