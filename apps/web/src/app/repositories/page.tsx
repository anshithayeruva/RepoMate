"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { FolderGit2, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState } from "@/components/common/StateFeedback";
import { OrbitalLoader } from "@/components/ui/OrbitalLoader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConnectRepoModal } from "@/components/repositories/ConnectRepoModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { useDebounce } from "@/hooks/useDebounce";
import { useRepositories } from "@/hooks/useRepositories";
import { formatRelativeTime, getLanguageColor } from "@/lib/format";
import type { RepositoryStatus } from "@/types";
import styles from "./page.module.css";

export default function RepositoriesPage() {
  const { repositories, loading, error, reload, addRepository } = useRepositories();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RepositoryStatus>("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"updated" | "name" | "files">("updated");
  const [modalOpen, setModalOpen] = useState(false);

  const debouncedQuery = useDebounce(query, 180);

  const languages = useMemo(() => {
    const set = new Set<string>();
    repositories.forEach((r) => set.add(r.primaryLanguage));
    return Array.from(set).sort();
  }, [repositories]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return repositories
      .filter((repo) => {
        if (statusFilter !== "all" && repo.status !== statusFilter) return false;
        if (languageFilter !== "all" && repo.primaryLanguage !== languageFilter) return false;
        if (!q) return true;
        return (
          repo.fullName.toLowerCase().includes(q) ||
          repo.description.toLowerCase().includes(q) ||
          repo.primaryLanguage.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.fullName.localeCompare(b.fullName);
        if (sortBy === "files") return b.totalFiles - a.totalFiles;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [repositories, debouncedQuery, statusFilter, languageFilter, sortBy]);

  return (
    <div className="pageContainer">
      <PageHeader
        eyebrow="Workspace"
        title="Repositories"
        description="Connect and inspect your codebases. Select a repository to explore files, structure, dependencies, or semantic search."
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} />
            Connect Repository
          </Button>
        }
      />

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={14} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search repositories..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className={styles.filters}>
          <select
            className={styles.select}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | RepositoryStatus)}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="indexed">Indexed</option>
            <option value="indexing">Indexing</option>
            <option value="queued">Queued</option>
            <option value="error">Failed</option>
          </select>

          <select
            className={styles.select}
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            aria-label="Filter by language"
          >
            <option value="all">All Languages</option>
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <select
            className={styles.select}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "updated" | "name" | "files")}
            aria-label="Sort repositories"
          >
            <option value="updated">Sort: Recently Updated</option>
            <option value="files">Sort: Most Files</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
        </div>
      </div>

      {loading && <OrbitalLoader message="Loading repositories" />}

      {error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon={<FolderGit2 size={20} />}
          title="No repositories found"
          description="Try adjusting your search filters or connect a new repository to begin indexing."
          action={
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              <Plus size={14} />
              Connect Repository
            </Button>
          }
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <Card>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Repository</th>
                  <th>Language</th>
                  <th>Visibility</th>
                  <th>Status</th>
                  <th>Last Indexed</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((repo) => (
                  <tr key={repo.id}>
                    <td>
                      <Link href={`/repositories/${repo.id}`} className={styles.repoNameLink}>
                        {repo.fullName}
                      </Link>
                      <div className={styles.repoBranch}>
                        {repo.defaultBranch} · {repo.totalFiles} files
                      </div>
                    </td>
                    <td>
                      <span className={styles.langCell}>
                        <span
                          className={styles.langDot}
                          style={{ backgroundColor: getLanguageColor(repo.primaryLanguage) }}
                        />
                        {repo.primaryLanguage}
                      </span>
                    </td>
                    <td>
                      <Badge tone="neutral">{repo.visibility}</Badge>
                    </td>
                    <td>
                      <StatusBadge status={repo.status} />
                    </td>
                    <td>{formatRelativeTime(repo.lastIndexedAt)}</td>
                    <td>
                      <div className={styles.actionsCell}>
                        <Link href={`/repositories/${repo.id}`}>
                          <Button variant="secondary" size="sm">
                            Open
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConnectRepoModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={async (input) => {
          await addRepository(input);
        }}
      />
    </div>
  );
}
