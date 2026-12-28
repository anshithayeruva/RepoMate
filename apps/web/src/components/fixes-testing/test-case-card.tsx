"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, FlaskConical, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { GeneratedTest } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

interface TestCaseCardProps {
  test: GeneratedTest;
  onAddToChanges: (testId: string) => void;
}

export function TestCaseCard({ test, onAddToChanges }: TestCaseCardProps) {
  const [showCode, setShowCode] = useState(false);

  return (
    <div className={styles.card}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 8,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <FlaskConical size={15} color="var(--accent-mist)" />
            <span style={{ fontSize: 14, fontWeight: 600 }}>{test.name}</span>
            <span className={styles.labelChip}>{test.category.replace("_", " ")}</span>
            <span className={styles.labelChip}>{test.framework}</span>
          </div>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11.5,
              color: "var(--text-muted)",
              marginTop: 4,
            }}
          >
            {test.filePath}
          </div>
        </div>

        <span
          className={`${styles.badge} ${
            test.status === "added_to_changes" ? styles.badgeCompleted : styles.badgeNeutral
          }`}
        >
          {test.status === "added_to_changes" ? "Added to Changes" : "Generated (Not Run)"}
        </span>
      </div>

      <p style={{ margin: "0 0 8px 0", fontSize: 13, color: "var(--text-secondary)" }}>
        {test.description}
      </p>
      <p style={{ margin: "0 0 12px 0", fontSize: 12.5, color: "var(--accent-sage)" }}>
        Expected: {test.expectedBehavior}
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <Button variant="secondary" onClick={() => setShowCode((v) => !v)}>
          {showCode ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          {showCode ? "Hide Test Code" : "View Test Code"}
        </Button>

        {test.status !== "added_to_changes" && (
          <Button variant="primary" onClick={() => onAddToChanges(test.id)}>
            <PlusCircle size={14} />
            Add Test to Proposed Changes
          </Button>
        )}
      </div>

      {showCode && (
        <pre className={styles.codeBlock} style={{ marginTop: 12 }}>
          {test.code}
        </pre>
      )}
    </div>
  );
}
