"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { OrbitalLoader } from "@/components/ui/OrbitalLoader";
import { EmptyState } from "@/components/ui/EmptyState";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { RepositorySelector } from "@/components/bug-investigation/repository-selector";
import { RootCauseCard } from "@/components/bug-investigation/root-cause-card";
import { listRepositories } from "@/services/repository.service";
import { listIssues } from "@/services/issue.service";
import { getRootCauseReport } from "@/services/root-cause.service";
import type { GitHubIssue, Repository, RootCauseReport } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function RootCausePage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState("repomate-core");
  const [issues, setIssues] = useState<GitHubIssue[]>([]);
  const [selectedIssueId, setSelectedIssueId] = useState("issue-104");
  const [report, setReport] = useState<RootCauseReport | null>(null);
  const [loading, setLoading] = useState(true);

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
    let cancelled = false;
    setLoading(true);
    getRootCauseReport(selectedIssueId)
      .then((data) => {
        if (!cancelled) setReport(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedIssueId]);

  return (
    <div>
      <BugInvestigationHeader
        title="Root Cause Analysis"
        description="Inspect verified root causes, triggering conditions, and supporting source code evidence."
        actions={
          <>
            <RepositorySelector
              repositories={repositories}
              selectedRepoId={selectedRepoId}
              onChange={setSelectedRepoId}
            />
            <div className={styles.selectWrapper}>
              <span className={styles.selectLabel}>Issue</span>
              <select
                className={styles.select}
                value={selectedIssueId}
                onChange={(e) => setSelectedIssueId(e.target.value)}
                aria-label="Select investigated issue"
              >
                {issues.map((issue) => (
                  <option key={issue.id} value={issue.id}>
                    #{issue.number} · {issue.title.slice(0, 36)}
                  </option>
                ))}
              </select>
            </div>
            <Link href="/bug-investigation/affected-modules">
              <Button variant="primary">
                Affected Modules
                <ArrowRight size={14} />
              </Button>
            </Link>
          </>
        }
      />

      {loading ? (
        <OrbitalLoader variant="subpage" message="Loading root cause report..." />
      ) : !report ? (
        <EmptyState
          icon={<AlertTriangle size={28} />}
          title="No root cause report available"
          description="Run an AI bug investigation on this issue first to generate a root cause report."
        />
      ) : (
        <RootCauseCard report={report} />
      )}
    </div>
  );
}
