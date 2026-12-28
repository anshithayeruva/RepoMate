"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  FolderTree,
  GitBranch,
  GitCommitHorizontal,
  Layers3,
  Network,
  RefreshCw,
  Search,
} from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatRelativeTime } from "@/lib/format";
import type { Repository } from "@/types";
import styles from "./RepositoryHeader.module.css";

export interface RepositoryHeaderProps {
  repository: Repository;
  onReindex?: () => void;
  reindexing?: boolean;
}

export function RepositoryHeader({
  repository,
  onReindex,
  reindexing = false,
}: RepositoryHeaderProps) {
  const pathname = usePathname();
  const basePath = `/repositories/${repository.id}`;

  const tabs = [
    { label: "Overview & Files", href: basePath, icon: <FolderTree size={15} />, exact: true },
    { label: "Structure Analysis", href: `${basePath}/structure`, icon: <Layers3 size={15} /> },
    { label: "Dependency Graph", href: `${basePath}/dependencies`, icon: <Network size={15} /> },
    { label: "Semantic Search", href: `${basePath}/search`, icon: <Search size={15} /> },
  ];

  return (
    <div className={styles.headerCard}>
      <div className={styles.top}>
        <div className={styles.identity}>
          <Link href="/repositories" className={styles.backLink}>
            <ArrowLeft size={13} />
            Back to Repositories
          </Link>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{repository.fullName}</h1>
            <StatusBadge status={reindexing ? "indexing" : repository.status} />
            <Badge tone="neutral">{repository.visibility}</Badge>
          </div>
          <p className={styles.description}>{repository.description}</p>
          <div className={styles.metaRow}>
            <span className={styles.metaItem}>
              <GitBranch size={13} />
              {repository.defaultBranch}
            </span>
            <span className={styles.metaItem}>
              <GitCommitHorizontal size={13} />
              <code>{repository.lastCommitSha}</code>
            </span>
            <span className={styles.metaItem}>
              <Clock size={13} />
              Indexed {formatRelativeTime(repository.lastIndexedAt)}
            </span>
          </div>
        </div>

        <div className={styles.actions}>
          {onReindex && (
            <Button variant="primary" size="md" onClick={onReindex} disabled={reindexing}>
              <RefreshCw size={14} className={reindexing ? "spin" : ""} />
              {reindexing ? "Indexing..." : "Re-index Repo"}
            </Button>
          )}
        </div>
      </div>

      <nav className={styles.tabs} aria-label="Repository sections">
        {tabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href
            : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`${styles.tab} ${isActive ? styles.tabActive : ""}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
