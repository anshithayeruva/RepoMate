"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Play, Terminal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { InvestigationProgress } from "@/components/bug-investigation/investigation-progress";
import { InvestigationTimeline } from "@/components/bug-investigation/investigation-timeline";
import { AnalysisReport } from "@/components/bug-investigation/analysis-report";
import { getIssueById } from "@/services/issue.service";
import {
  getInvestigation,
  startInvestigation,
  subscribeToInvestigationProgress,
} from "@/services/bug-analysis.service";
import type { GitHubIssue, IssueInvestigation } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function IssueAnalysisPage() {
  const params = useParams<{ issueId: string }>();
  const issueId = params?.issueId ?? "issue-104";

  const [issue, setIssue] = useState<GitHubIssue | null>(null);
  const [investigation, setInvestigation] = useState<IssueInvestigation | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([getIssueById(issueId), getInvestigation(issueId)])
      .then(async ([issueData, invData]) => {
        if (cancelled) return;
        setIssue(issueData);
        if (issueData && (!invData || invData.status === "pending")) {
          const started = await startInvestigation(issueData.id, issueData.repositoryId);
          if (!cancelled) setInvestigation(started);
        } else {
          setInvestigation(invData);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const unsubscribe = subscribeToInvestigationProgress(issueId, (updated) => {
      if (!cancelled) setInvestigation(updated);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [issueId]);

  const handleStart = async () => {
    if (!issue) return;
    setStarting(true);
    try {
      const updated = await startInvestigation(issue.id, issue.repositoryId);
      setInvestigation(updated);
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, color: "var(--text-secondary)" }}>
        Loading AI bug analysis workspace...
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title={issue ? `#${issue.number}: ${issue.title}` : `Issue ${issueId}`}
        description={
          issue
            ? `${issue.repositoryName} · AI-assisted bug investigation & evidence collection`
            : "AI-assisted bug investigation workspace"
        }
        actions={
          <>
            <Button variant="secondary" onClick={handleStart} disabled={starting}>
              <Play size={14} />
              {starting ? "Running..." : "Re-run Investigation"}
            </Button>
            <Link href="/bug-investigation/root-cause">
              <Button variant="primary">
                Root Cause
                <ArrowRight size={14} />
              </Button>
            </Link>
          </>
        }
      />

      {issue?.errorLogs && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>
            <Terminal size={16} color="var(--accent-blush)" />
            Error & Symptom Context
          </h2>
          <pre className={styles.codeBlock}>{issue.errorLogs}</pre>
        </div>
      )}

      {investigation && (
        <div className={styles.grid2}>
          <InvestigationProgress
            progress={investigation.progress}
            status={investigation.status}
            stages={investigation.stages}
          />
          <InvestigationTimeline events={investigation.timeline} />
        </div>
      )}

      {investigation?.report && <AnalysisReport report={investigation.report} />}
    </div>
  );
}
