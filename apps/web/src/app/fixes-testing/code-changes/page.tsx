"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { CodeDiffViewer } from "@/components/fixes-testing/code-diff-viewer";
import { listProposedFixes } from "@/services/fix-generation.service";
import { submitFixApproval } from "@/services/code-changes.service";
import type { ProposedFix } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function CodeChangesPage() {
  const [fixes, setFixes] = useState<ProposedFix[]>([]);
  const [selectedFixId, setSelectedFixId] = useState("fix-104-v1");
  const [selectedFileId, setSelectedFileId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    listProposedFixes().then((data) => {
      setFixes(data);
      if (data[0]) {
        setSelectedFixId(data[0].id);
        if (data[0].files[0]) setSelectedFileId(data[0].files[0].id);
      }
    });
  }, []);

  const currentFix = fixes.find((f) => f.id === selectedFixId) ?? fixes[0];
  const currentFile =
    currentFix?.files.find((f) => f.id === selectedFileId) ?? currentFix?.files[0];

  const handleDecision = async (decision: "approved" | "rejected") => {
    if (!currentFix) return;
    setSubmitting(true);
    try {
      const approval = await submitFixApproval(currentFix.id, decision);
      setFixes((prev) =>
        prev.map((f) =>
          f.id === currentFix.id ? { ...f, approval } : f
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title="Code Changes & Diff Review"
        description="Review before-and-after code diffs and explicitly approve or reject proposed changes."
        actions={
          <>
            <div className={styles.selectWrapper}>
              <span className={styles.selectLabel}>Proposed Fix</span>
              <select
                className={styles.select}
                value={selectedFixId}
                onChange={(e) => setSelectedFixId(e.target.value)}
                aria-label="Select proposed fix"
              >
                {fixes.map((fix) => (
                  <option key={fix.id} value={fix.id}>
                    {fix.id} · {fix.title.slice(0, 30)}
                  </option>
                ))}
              </select>
            </div>
            <Link href="/fixes-testing/test-generation">
              <Button variant="primary">
                Generate Tests
                <ArrowRight size={14} />
              </Button>
            </Link>
          </>
        }
      />

      {!currentFix || !currentFile ? (
        <EmptyState
          icon={<Check size={28} />}
          title="No proposed code changes"
          description="Generate a fix first from the AI Fix Generation page."
        />
      ) : (
        <>
          <div className={styles.card}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{currentFile.summary}</div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                  {currentFile.aiExplanation}
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span
                  className={`${styles.badge} ${
                    currentFix.approval.status === "approved"
                      ? styles.badgeCompleted
                      : currentFix.approval.status === "rejected"
                      ? styles.badgeFailed
                      : styles.badgeWarning
                  }`}
                >
                  {currentFix.approval.status}
                  {currentFix.approval.appliedByBackend ? " (Applied)" : " (Not Applied)"}
                </span>

                <Button
                  variant="secondary"
                  onClick={() => handleDecision("rejected")}
                  disabled={submitting}
                >
                  <X size={14} />
                  Reject Changes
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleDecision("approved")}
                  disabled={submitting}
                >
                  <Check size={14} />
                  Approve Changes
                </Button>
              </div>
            </div>
          </div>

          <CodeDiffViewer fileChange={currentFile} />
        </>
      )}
    </div>
  );
}
