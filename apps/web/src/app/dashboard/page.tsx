"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Bug,
  CheckCircle2,
  FolderGit2,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { ErrorState, LoadingState } from "@/components/common/StateFeedback";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatRelativeTime } from "@/lib/format";
import { getDashboardOverview } from "@/services/dashboard.service";
import type { DashboardOverview } from "@/types";
import styles from "./page.module.css";

export default function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const data = await getDashboardOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard overview.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview(false);
  }, [loadOverview]);

  const stats = overview?.stats;
  const recentActivity = [
    ...(overview?.recentInvestigations ?? []).slice(0, 3).map((inv) => ({
      id: `inv-${inv.id}`,
      title: inv.issueTitle,
      subtitle: `${inv.repositoryName} · Investigation`,
      time: formatRelativeTime(inv.startedAt),
      status: inv.status,
      tone: (inv.status === "completed"
        ? "sage"
        : inv.status === "failed"
        ? "coral"
        : "amber") as "sage" | "coral" | "amber",
      href: `/bug-investigation/analysis/${inv.issueId}`,
    })),
    ...(overview?.recentFixes ?? []).slice(0, 2).map((fix) => ({
      id: `fix-${fix.id}`,
      title: fix.title,
      subtitle: `${fix.filesCount} file(s) · Fix Proposal`,
      time: "Pending review",
      status: fix.approvalStatus,
      tone: (fix.approvalStatus === "approved"
        ? "sage"
        : fix.approvalStatus === "rejected"
        ? "coral"
        : "amber") as "sage" | "coral" | "amber",
      href: "/fixes-testing/fix-generation",
    })),
  ];

  return (
    <div className="pageContainer">
      <PageHeader
        eyebrow="Overview"
        title="Welcome to RepoMate"
        description="A quiet overview of your connected repositories, open investigations, proposed fixes, and AI agents."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => void loadOverview(true)}
              disabled={refreshing}
            >
              <RefreshCw size={14} className={refreshing ? "spin" : ""} />
              {refreshing ? "Refreshing..." : "Refresh"}
            </Button>
            <Link href="/repositories">
              <Button variant="primary">
                <FolderGit2 size={15} />
                Open Repositories
              </Button>
            </Link>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={() => void loadOverview(true)} />}

      <div className="statsGrid">
        <Link href="/repositories">
          <StatCard
            label="Repositories"
            value={loading ? "—" : (stats?.totalRepositories ?? 0)}
            meta={`${stats?.indexedRepositories ?? 0} indexed and searchable`}
            icon={<FolderGit2 size={16} />}
          />
        </Link>
        <Link href="/bug-investigation/issues">
          <StatCard
            label="Open Issues"
            value={loading ? "—" : (stats?.openIssues ?? 0)}
            meta={`${stats?.totalInvestigations ?? 0} investigations started`}
            metaTone={(stats?.openIssues ?? 0) > 0 ? "warning" : "default"}
            icon={<Bug size={16} />}
          />
        </Link>
        <Link href="/fixes-testing/fix-generation">
          <StatCard
            label="Proposed Fixes"
            value={loading ? "—" : (stats?.generatedFixes ?? 0)}
            meta="Awaiting review or verified"
            icon={<Wrench size={16} />}
          />
        </Link>
        <Link href="/fixes-testing/test-execution">
          <StatCard
            label="Tests Passed"
            value={loading ? "—" : (stats?.testsPassed ?? 0)}
            meta={`${stats?.totalTestsExecuted ?? 0} total sandbox runs`}
            metaTone="positive"
            icon={<CheckCircle2 size={16} />}
          />
        </Link>
      </div>

      {loading ? (
        <LoadingState message="Loading workspace overview..." />
      ) : (
        <div className={styles.asymGrid}>
          <Card>
            <CardHeader
              title="Repositories"
              subtitle="Recently connected codebases"
              action={
                <Link href="/repositories">
                  <Button variant="ghost" size="sm">
                    View all <ArrowRight size={13} />
                  </Button>
                </Link>
              }
            />
            <div>
              {(overview?.repositories.length ?? 0) === 0 ? (
                <div className={styles.emptyPad}>
                  No repositories connected yet. Open Repositories to connect a GitHub repository
                  and start indexing.
                </div>
              ) : (
                (overview?.repositories ?? []).map((repo) => (
                  <Link key={repo.id} href={`/repositories/${repo.id}`} className={styles.row}>
                    <div className={styles.rowMain}>
                      <span className={styles.rowTitle}>
                        {repo.owner}/{repo.name}
                      </span>
                      <span className={styles.rowSub}>
                        <span>{repo.primaryLanguage || "Unknown"}</span>
                        <span>·</span>
                        <span>{repo.totalFiles} files</span>
                        <span>·</span>
                        <span>
                          {repo.lastIndexedAt
                            ? `Indexed ${formatRelativeTime(repo.lastIndexedAt)}`
                            : "Not indexed"}
                        </span>
                      </span>
                    </div>
                    <div className={styles.rowMeta}>
                      <StatusBadge status={repo.status as "indexed"} />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </Card>

          <div className={styles.stack}>
            <Card>
              <CardHeader
                title="AI Agent Status"
                subtitle="Central workflow orchestration"
                action={
                  <Link href="/agents/orchestrator">
                    <Button variant="ghost" size="sm">
                      Orchestrator <ArrowRight size={13} />
                    </Button>
                  </Link>
                }
              />
              <div className={styles.row}>
                <div className={styles.rowMain}>
                  <span className={styles.rowTitle}>
                    <Bot size={14} style={{ marginRight: 6, verticalAlign: "text-bottom" }} />
                    {overview?.agentsSummary.totalAgents ?? 9} Specialized Agents
                  </span>
                  <span className={styles.rowSub}>
                    {overview?.agentsSummary.workingAgents ?? 0} working ·{" "}
                    {overview?.agentsSummary.idleAgents ?? 9} idle
                  </span>
                </div>
                <Badge tone={overview?.orchestrator.status === "busy" ? "amber" : "sage"}>
                  {overview?.orchestrator.status ?? "ready"}
                </Badge>
              </div>
              <div className={styles.summaryStrip}>
                <span>
                  {overview?.orchestrator.completedWorkflows ?? 0} completed workflows
                </span>
                <span>{overview?.orchestrator.activeWorkflows ?? 0} active</span>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recent Activity"
                subtitle="Latest investigations and fixes"
              />
              <div>
                {recentActivity.length === 0 ? (
                  <div className={styles.emptyPad}>
                    No recent investigations or fixes yet. Start by inspecting an issue in Bug
                    Investigation.
                  </div>
                ) : (
                  recentActivity.map((item) => (
                    <Link key={item.id} href={item.href} className={styles.row}>
                      <div className={styles.rowMain}>
                        <span className={styles.rowTitle}>{item.title}</span>
                        <span className={styles.rowSub}>
                          <span>{item.subtitle}</span>
                          <span>·</span>
                          <span>{item.time}</span>
                        </span>
                      </div>
                      <Badge tone={item.tone}>{item.status}</Badge>
                    </Link>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
