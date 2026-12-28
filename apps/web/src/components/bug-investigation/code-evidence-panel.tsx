"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, FileCode2, ShieldCheck } from "lucide-react";
import type { CodeEvidence } from "@/types";
import styles from "./bug-investigation.module.css";

interface CodeEvidencePanelProps {
  evidence: CodeEvidence[];
  title?: string;
}

export function CodeEvidencePanel({
  evidence,
  title = "Supporting Code Evidence",
}: CodeEvidencePanelProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (evidence[0]) initial[evidence[0].id] = true;
    return initial;
  });

  const toggle = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>
        <FileCode2 size={16} color="var(--accent-mist)" />
        {title}
      </h2>

      {evidence.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          No code evidence attached yet.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {evidence.map((item) => {
            const isOpen = !!expandedIds[item.id];
            return (
              <div
                key={item.id}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-elevated)",
                  overflow: "hidden",
                }}
              >
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "10px 14px",
                    background: "transparent",
                    border: "none",
                    textAlign: "left",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 12.5,
                        color: "var(--accent-mist)",
                      }}
                    >
                      {item.filePath}:{item.startLine}-{item.endLine}
                    </span>
                    {item.functionName && (
                      <span className={styles.labelChip}>{item.functionName}()</span>
                    )}
                  </div>
                  <span
                    className={`${styles.badge} ${
                      item.isVerified ? styles.badgeCompleted : styles.badgeWarning
                    }`}
                  >
                    <ShieldCheck size={12} />
                    {item.isVerified ? "Verified Evidence" : "AI Candidate"}
                  </span>
                </button>

                {isOpen && (
                  <div style={{ padding: "0 14px 14px 14px" }}>
                    <p
                      style={{
                        margin: "0 0 10px 0",
                        fontSize: 12.5,
                        color: "var(--text-secondary)",
                      }}
                    >
                      {item.relevanceReason}
                    </p>
                    <pre className={styles.codeBlock}>{item.snippet}</pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
