"use client";

import React, { useEffect, useState } from "react";
import { Bug, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { RepositorySelector } from "@/components/bug-investigation/repository-selector";
import { IssueFilters } from "@/components/bug-investigation/issue-filters";
import { IssueTable } from "@/components/bug-investigation/issue-table";
import { IssueDetailPanel } from "@/components/bug-investigation/issue-detail-panel";
import { listRepositories } from "@/services/repository.service";
import { listIssues, syncGitHubIssues } from "@/services/issue.service";
import type { GitHubIssue, Repository } from "@/types";

export default function IssuesPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState<string>("repomate-core");
  const [issues, setIssues] = useState<GitHubIssue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<GitHubIssue | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    listRepositories()
      .then((repos) => {
        setRepositories(repos);
        if (repos.length > 0) {
          setSelectedRepoId(repos[0].id);
        }
      })
      .catch(() => {
        // Fallback handled by RepositorySelector
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listIssues({
      repositoryId: selectedRepoId,
      status: statusFilter,
      priority: priorityFilter,
      search,
    })
      .then((data) => {
        if (!cancelled) setIssues(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRepoId, statusFilter, priorityFilter, search]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const synced = await syncGitHubIssues(selectedRepoId);
      setIssues(synced);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <BugInvestigationHeader
        title="Bug Investigation"
        description="Synchronize GitHub issues, inspect stack traces, and launch AI-powered root cause investigations."
        actions={
          <>
            <RepositorySelector
              repositories={repositories}
              selectedRepoId={selectedRepoId}
              onChange={setSelectedRepoId}
            />
            <Button variant="secondary" onClick={handleSync} disabled={syncing}>
              <RefreshCw size={14} className={syncing ? "spin" : ""} />
              {syncing ? "Syncing..." : "Sync GitHub Issues"}
            </Button>
          </>
        }
      />

      <IssueFilters
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
      />

      {loading ? (
        <div
          style={{
            padding: 40,
            textAlign: "center",
            color: "var(--text-secondary)",
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          Loading GitHub issues...
        </div>
      ) : issues.length === 0 ? (
        <EmptyState
          icon={<Bug size={28} />}
          title="No matching issues"
          description="Try adjusting your search or status/priority filters, or sync issues from GitHub."
        />
      ) : (
        <IssueTable
          issues={issues}
          selectedIssueId={selectedIssue?.id}
          onSelectIssue={setSelectedIssue}
        />
      )}

      <IssueDetailPanel issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
    </div>
  );
}
