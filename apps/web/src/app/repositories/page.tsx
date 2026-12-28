"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  FileCode2,
  FolderGit2,
  GitBranch,
  Layers3,
  Network,
  Plus,
  Search,
} from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConnectRepoModal } from "@/components/repositories/ConnectRepoModal";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useDebounce } from "@/hooks/useDebounce";
import { useRepositories } from "@/hooks/useRepositories";
import { formatNumber, formatRelativeTime, getLanguageColor } from "@/lib/format";
import type { RepositoryStatus } from "@/types";
import styles from "./page.module.css";

export default function RepositoriesPage() {
  const { repositories, loading, error, addRepository } = useRepositories();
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
      <div className="pageHeader">
        <div className="pageTitleGroup">
          <h1 className="pageTitle">Repository Explorer</h1>
          <p className="pageSubtitle">
            Manage connected repositories, monitor indexing status, and launch code analysis tools.
          </p>
        </div>
        <div className="pageActions">
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} />
            Connect Repository
          </Button>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search repositories by name, description, or language..."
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

      {error && (
        <EmptyState
          icon={<AlertTriangle size={20} />}
          title="Unable to load repositories"
          description={error}
        />
      )}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon={<FolderGit2 size={20} />}
          title="No matching repositories"
          description="Try clearing your search filters or connect a new repository to begin indexing."
          action={
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              <Plus size={14} />
              Connect Repository
            </Button>
          }
        />
      )}

      {!error && filtered.length > 0 && (
        <div className={styles.repoGrid}>
          {filtered.map((repo) => (
            <div key={repo.id} className={styles.repoCard}>
              <div className={styles.cardTop}>
                <div>
                  <Link href={`/repositories/${repo.id}`}>
                    <h2 className={styles.repoTitle}>{repo.fullName}</h2>
                  </Link>
                  <div className={styles.repoBranch}>
                    <GitBranch size={12} />
                    <span>{repo.defaultBranch}</span>
                    <span>·</span>
                    <code>{repo.lastCommitSha}</code>
                  </div>
                </div>
                <StatusBadge status={repo.status} />
              </div>

              <p className={styles.repoDesc}>{repo.description}</p>

              <div className={styles.langBar} title={repo.languages.map((l) => `${l.language} ${l.percentage}%`).join(" · ")}>
                {repo.languages.map((lang) => (
                  <div
                    key={lang.language}
                    style={{
                      width: `${lang.percentage}%`,
                      backgroundColor: lang.color,
                    }}
                  />
                ))}
              </div>

              <div className={styles.metrics}>
                <div className={styles.metricGroup}>
                  <span className={styles.metricItem}>
                    <span
                      className={styles.langDot}
                      style={{ backgroundColor: getLanguageColor(repo.primaryLanguage) }}
                    />
                    {repo.primaryLanguage}
                  </span>
                  <span className={styles.metricItem}>
                    <FileCode2 size={13} />
                    {formatNumber(repo.totalFiles)} files
                  </span>
                  <span className={styles.metricItem}>
                    <Layers3 size={13} />
                    {formatNumber(repo.totalSymbols)} symbols
                  </span>
                  <span className={styles.metricItem}>
                    <Network size={13} />
                    {formatNumber(repo.dependencyCount)} edges
                  </span>
                </div>
                <span>Indexed {formatRelativeTime(repo.lastIndexedAt)}</span>
              </div>

              <div className={styles.cardFooter}>
                <div className={styles.quickLinks}>
                  <Link href={`/repositories/${repo.id}/structure`} className={styles.quickLink}>
                    Structure
                  </Link>
                  <Link href={`/repositories/${repo.id}/dependencies`} className={styles.quickLink}>
                    Dependencies
                  </Link>
                  <Link href={`/repositories/${repo.id}/search`} className={styles.quickLink}>
                    Search
                  </Link>
                </div>
                <Link href={`/repositories/${repo.id}`}>
                  <Button variant="secondary" size="sm">
                    Open Workspace
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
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
