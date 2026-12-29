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
  SearchCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { StatCard } from "@/components/common/StatCard";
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

  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const stats = overview?.stats;

  return (
    <div className="pageContainer">
      <div className="pageHeader">
        <div className="pageTitleGroup">
          <h1 className="pageTitle">Dashboard</h1>
          <p className="pageSubtitle">
            Your engineering workspace at a glance. Welcome back — {todayLabel}.
          </p>
        </div>
        <div className="pageActions">
          <Button variant="secondary" onClick={() => void loadOverview(true)} disabled={refreshing}>
            <RefreshCw size={14} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
          <Link href="/repositories">
            <Button variant="primary">
              <FolderGit2 size={15} />
              Repositories
            </Button>
          </Link>
        </div>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <div className={styles.sixStatsGrid}>
        <Link href="/repositories" className={styles.statLink}>
          <StatCard
            label="Total Repositories"
            value={loading ? "—" : (stats?.totalRepositories ?? 0)}
            meta="Connected workspaces"
            icon={<FolderGit2 size={16} />}
          />
        </Link>
        <Link href="/repositories" className={styles.statLink}>
          <StatCard
            label="Indexed Repositories"
            value={loading ? "—" : (stats?.indexedRepositories ?? 0)}
            meta="Ready for AST & search"
            metaTone="positive"
            icon={<Sparkles size={16} />}
          />
        </Link>
        <Link href="/bug-investigation/issues" className={styles.statLink}>
          <StatCard
            label="Open Issues"
            value={loading ? "—" : (stats?.openIssues ?? 0)}
            meta="Tracked GitHub bugs"
            metaTone={(stats?.openIssues ?? 0) > 0 ? "warning" : "default"}
            icon={<Bug size={16} />}
          />
        </Link>
        <Link href="/bug-investigation" className={styles.statLink}>
          <StatCard
            label="Investigations"
            value={loading ? "—" : (stats?.totalInvestigations ?? 0)}
            meta="AI root cause runs"
            icon={<SearchCheck size={16} />}
          />
        </Link>
        <Link href="/fixes-testing/fix-generation" className={styles.statLink}>
          <StatCard
            label="Generated Fixes"
            value={loading ? "—" : (stats?.generatedFixes ?? 0)}
            meta="Patch proposals"
            icon={<Wrench size={16} />}
          />
        </Link>
        <Link href="/fixes-testing/test-execution" className={styles.statLink}>
          <StatCard
            label="Tests Passed"
            value={loading ? "—" : (stats?.testsPassed ?? 0)}
            meta={`${stats?.totalTestsExecuted ?? 0} total runs`}
            metaTone="positive"
            icon={<CheckCircle2 size={16} />}
          />
        </Link>
      </div>

      <div className="twoColGrid">
        <Card>
          <CardHeader
            title="Your Repositories"
            subtitle="Connected GitHub & local repositories"
            action={
              <Link href="/repositories">
                <Button variant="ghost" size="sm">
                  View all <ArrowRight size={13} />
                </Button>
              </Link>
            }
          />
          <div>
            {!loading && (overview?.repositories.length ?? 0) === 0 ? (
              <div className={styles.emptyPad}>
                No repositories connected yet. Connect a GitHub repository to begin indexing.
              </div>
            ) : (
              (overview?.repositories ?? []).map((repo) => (
                <Link key={repo.id} href={`/repositories/${repo.id}`} className={styles.repoRow}>
                  <div className={styles.repoMain}>
                    <span className={styles.repoName}>{repo.name}</span>
                    <span className={styles.repoSub}>
                      <span>{repo.owner}</span>
                      <span>·</span>
                      <span>{repo.primaryLanguage || "Unknown"}</span>
                      <span>·</span>
                      <span>{repo.totalFiles} files</span>
                    </span>
                  </div>
                  <div className={styles.repoMeta}>
                    <StatusBadge status={repo.status as "indexed"} />
                    <span className={styles.listSub}>
                      {repo.lastIndexedAt ? formatRelativeTime(repo.lastIndexedAt) : "Not indexed"}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="AI Agents & Orchestrator"
            subtitle="Multi-agent workflow status across Modules 1–4"
            action={
              <Link href="/agents">
                <Button variant="ghost" size="sm">
                  Open Agents <ArrowRight size={13} />
                </Button>
              </Link>
            }
          />
          <div>
            <div className={styles.listItem}>
              <div>
                <div className={styles.listTitle}>
                  <Bot size={14} style={{ marginRight: 6, verticalAlign: "text-bottom" }} />
                  Orchestrator Health
                </div>
                <div className={styles.listSub}>
                  {overview?.agentsSummary.totalAgents ?? 9} specialized agents registered (
                  {overview?.agentsSummary.workingAgents ?? 0} working,{" "}
                  {overview?.agentsSummary.idleAgents ?? 9} idle)
                </div>
              </div>
              <Badge tone={overview?.orchestrator.status === "busy" ? "amber" : "sage"}>
                {overview?.orchestrator.status ?? "online"}
              </Badge>
            </div>
            <div className={styles.listItem}>
              <div>
                <div className={styles.listTitle}>Workflow Runs</div>
                <div className={styles.listSub}>
                  {overview?.orchestrator.completedWorkflows ?? 0} completed ·{" "}
                  {overview?.orchestrator.activeWorkflows ?? 0} active ·{" "}
                  {overview?.orchestrator.failedWorkflows ?? 0} failed
                </div>
              </div>
              <Link href="/agents/orchestrator">
                <Button variant="secondary" size="sm">
                  Inspect
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>

      <div className="twoColGrid">
        <Card>
          <CardHeader
            title="Recent Bug Investigations"
            subtitle="Module 2 · Automated issue analysis & root cause"
            action={
              <Link href="/bug-investigation/issues">
                <Button variant="ghost" size="sm">
                  Issues <ArrowRight size={13} />
                </Button>
              </Link>
            }
          />
          <div>
            {(overview?.recentInvestigations.length ?? 0) === 0 ? (
              <div className={styles.emptyPad}>
                No bug investigations yet. Sync GitHub issues and start an investigation.
              </div>
            ) : (
              (overview?.recentInvestigations ?? []).map((inv) => (
                <Link
                  key={inv.id}
                  href={`/bug-investigation/analysis/${inv.issueId}`}
                  className={styles.listItem}
                >
                  <div>
                    <div className={styles.listTitle}>{inv.issueTitle}</div>
                    <div className={styles.listSub}>
                      {inv.repositoryName} · {formatRelativeTime(inv.startedAt)}
                    </div>
                  </div>
                  <Badge
                    tone={
                      inv.status === "completed"
                        ? "sage"
                        : inv.status === "failed"
                          ? "coral"
                          : "amber"
                    }
                  >
                    {inv.status} ({inv.progress}%)
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Fixes & Test Executions"
            subtitle="Module 3 · Proposed patches & isolated sandbox runs"
            action={
              <Link href="/fixes-testing">
                <Button variant="ghost" size="sm">
                  Fixes & Tests <ArrowRight size={13} />
                </Button>
              </Link>
            }
          />
          <div>
            {(overview?.recentFixes.length ?? 0) === 0 &&
            (overview?.recentExecutions.length ?? 0) === 0 ? (
              <div className={styles.emptyPad}>
                No generated fixes or sandbox test runs yet.
              </div>
            ) : (
              <>
                {(overview?.recentFixes ?? []).slice(0, 3).map((fix) => (
                  <Link
                    key={fix.id}
                    href="/fixes-testing/fix-generation"
                    className={styles.listItem}
                  >
                    <div>
                      <div className={styles.listTitle}>{fix.title}</div>
                      <div className={styles.listSub}>
                        {fix.filesCount} file(s) · Confidence {fix.confidenceLevel}%
                      </div>
                    </div>
                    <Badge
                      tone={
                        fix.approvalStatus === "approved"
                          ? "sage"
                          : fix.approvalStatus === "rejected"
                            ? "coral"
                            : "amber"
                      }
                    >
                      {fix.approvalStatus}
                    </Badge>
                  </Link>
                ))}
                {(overview?.recentExecutions ?? []).slice(0, 2).map((exec) => (
                  <Link
                    key={exec.id}
                    href="/fixes-testing/test-execution"
                    className={styles.listItem}
                  >
                    <div>
                      <div className={styles.listTitle}>Sandbox Execution {exec.id.slice(0, 8)}</div>
                      <div className={styles.listSub}>
                        {exec.passedTests}/{exec.totalTests} passed · {exec.durationMs}ms
                      </div>
                    </div>
                    <Badge tone={exec.status === "completed" ? "sage" : "coral"}>
                      {exec.status}
                    </Badge>
                  </Link>
                ))}
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
