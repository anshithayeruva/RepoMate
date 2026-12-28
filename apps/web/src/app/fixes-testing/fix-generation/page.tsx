"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { RepositorySelector } from "@/components/bug-investigation/repository-selector";
import { FixSummaryCard } from "@/components/fixes-testing/fix-summary-card";
import { listRepositories } from "@/services/repository.service";
import { listIssues } from "@/services/issue.service";
import { getRootCauseReport } from "@/services/root-cause.service";
import { generateFix, listProposedFixes } from "@/services/fix-generation.service";
import type { GitHubIssue, ProposedFix, Repository, RootCauseReport } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function FixGenerationPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState("repomate-core");
  const [issues, setIssues] = useState<GitHubIssue[]>([]);
  const [selectedIssueId, setSelectedIssueId] = useState("issue-104");
  const [rootCause, setRootCause] = useState<RootCauseReport | null>(null);
  const [fixes, setFixes] = useState<ProposedFix[]>([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    listRepositories()
      .then((repos) => {
        setRepositories(repos);
        if (repos.length > 0) setSelectedRepoId(repos[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    listIssues({ repositoryId: selectedRepoId }).then((data) => {
      setIssues(data);
      if (data.length > 0 && !data.some((i) => i.id === selectedIssueId)) {
        setSelectedIssueId(data[0].id);
      }
    });
  }, [selectedRepoId, selectedIssueId]);

  useEffect(() => {
    getRootCauseReport(selectedIssueId).then(setRootCause);
    listProposedFixes(selectedIssueId).then(setFixes);
  }, [selectedIssueId]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const created = await generateFix(selectedIssueId, selectedRepoId);
      setFixes((prev) => [created, ...prev.filter((f) => f.id !== created.id)]);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title="AI Fix Generation"
        description="Generate proposed code fixes from completed bug investigations without modifying repository files."
        actions={
          <>
            <RepositorySelector
              repositories={repositories}
              selectedRepoId={selectedRepoId}
              onChange={setSelectedRepoId}
            />
            <div className={styles.selectWrapper}>
              <span className={styles.selectLabel}>Investigation</span>
              <select
                className={styles.select}
                value={selectedIssueId}
                onChange={(e) => setSelectedIssueId(e.target.value)}
                aria-label="Select investigated issue"
              >
                {issues.map((issue) => (
                  <option key={issue.id} value={issue.id}>
                    #{issue.number} · {issue.title.slice(0, 34)}
                  </option>
                ))}
              </select>
            </div>
            <Button variant="primary" onClick={handleGenerate} disabled={generating || !rootCause}>
              {generating ? <RefreshCw size={14} className="spin" /> : <Sparkles size={14} />}
              {fixes.length > 0 ? "Regenerate Fix" : "Generate Fix"}
            </Button>
          </>
        }
      />

      {rootCause && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Root Cause Context</h2>
          <p style={{ margin: "0 0 8px 0", fontWeight: 600, fontSize: 13.5 }}>{rootCause.summary}</p>
          <p style={{ margin: "0 0 10px 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {rootCause.explanation}
          </p>
          <div className={styles.labelList}>
            <span className={styles.labelChip} style={{ fontFamily: "var(--font-mono)" }}>
              {rootCause.primaryFile} → {rootCause.primaryFunction}()
            </span>
          </div>
        </div>
      )}

      {fixes.map((fix) => (
        <FixSummaryCard key={fix.id} fix={fix} />
      ))}
    </div>
  );
}
