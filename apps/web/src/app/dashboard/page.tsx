"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  FolderGit2,
  Layers3,
  Network,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { StatCard } from "@/components/common/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { useRepositories } from "@/hooks/useRepositories";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import styles from "./page.module.css";

export default function DashboardPage() {
  const { repositories, loading } = useRepositories();

  const totalFiles = repositories.reduce((sum, r) => sum + r.totalFiles, 0);
  const totalChunks = repositories.reduce((sum, r) => sum + r.totalChunks, 0);
  const indexedCount = repositories.filter((r) => r.status === "indexed").length;
  const totalSymbols = repositories.reduce((sum, r) => sum + r.totalSymbols, 0);

  return (
    <div className="pageContainer">
      <div className="pageHeader">
        <div className="pageTitleGroup">
          <h1 className="pageTitle">Workspace Overview</h1>
          <p className="pageSubtitle">
            Module 1 · Repository intelligence, automated indexing, structure analysis, dependency
            graphs, and semantic code search.
          </p>
        </div>
        <div className="pageActions">
          <Link href="/repositories">
            <Button variant="primary">
              <FolderGit2 size={15} />
              Open Repository Explorer
            </Button>
          </Link>
        </div>
      </div>

      <div className="statsGrid">
        <StatCard
          label="Connected Repositories"
          value={loading ? "—" : repositories.length}
          meta={`${indexedCount} fully indexed`}
          metaTone="positive"
          icon={<FolderGit2 size={16} />}
        />
        <StatCard
          label="Indexed Source Files"
          value={loading ? "—" : formatNumber(totalFiles)}
          meta="Across active branches"
          icon={<RefreshCw size={16} />}
        />
        <StatCard
          label="Extracted AST Symbols"
          value={loading ? "—" : formatNumber(totalSymbols)}
          meta="Classes, functions, interfaces"
          icon={<Layers3 size={16} />}
        />
        <StatCard
          label="Semantic Vector Chunks"
          value={loading ? "—" : formatNumber(totalChunks)}
          meta="Ready for hybrid search"
          metaTone="positive"
          icon={<Sparkles size={16} />}
        />
      </div>

      <div className="twoColGrid">
        <Card>
          <CardHeader
            title="Recent Repositories"
            subtitle="Jump directly into any indexed workspace"
            action={
              <Link href="/repositories">
                <Button variant="ghost" size="sm">
                  View all <ArrowRight size={13} />
                </Button>
              </Link>
            }
          />
          <div>
            {repositories.slice(0, 4).map((repo) => (
              <Link key={repo.id} href={`/repositories/${repo.id}`} className={styles.repoRow}>
                <div className={styles.repoMain}>
                  <span className={styles.repoName}>{repo.fullName}</span>
                  <span className={styles.repoDesc}>{repo.description}</span>
                </div>
                <div className={styles.repoMeta}>
                  <StatusBadge status={repo.status} />
                  <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                    {formatRelativeTime(repo.lastIndexedAt)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Module 1 Capabilities"
            subtitle="Explore features on repomate-ai/repomate-core"
          />
          <div className={styles.quickGrid}>
            <Link href="/repositories/repomate-core" className={styles.quickCard}>
              <div className={styles.quickTitle}>
                <FolderGit2 size={15} color="#DCE7E8" />
                Repository & Indexing
              </div>
              <p className={styles.quickDesc}>
                Browse file trees, inspect code previews, and monitor the 5-stage automated indexing
                pipeline.
              </p>
            </Link>
            <Link href="/repositories/repomate-core/structure" className={styles.quickCard}>
              <div className={styles.quickTitle}>
                <Layers3 size={15} color="#A9B9AE" />
                Code Structure Analysis
              </div>
              <p className={styles.quickDesc}>
                Review language breakdown, module boundaries, complexity hotspots, and AST symbols.
              </p>
            </Link>
            <Link href="/repositories/repomate-core/dependencies" className={styles.quickCard}>
              <div className={styles.quickTitle}>
                <Network size={15} color="#DCE7E8" />
                Dependency Graph
              </div>
              <p className={styles.quickDesc}>
                Inspect interactive imports, layer boundaries, external packages, and circular
                dependency alerts.
              </p>
            </Link>
            <Link href="/repositories/repomate-core/search" className={styles.quickCard}>
              <div className={styles.quickTitle}>
                <Search size={15} color="#A9B9AE" />
                Semantic Code Search
              </div>
              <p className={styles.quickDesc}>
                Query code in natural language with similarity scoring, filters, and matched code
                snippets.
              </p>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
