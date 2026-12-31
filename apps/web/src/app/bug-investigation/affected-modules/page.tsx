"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Network } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { OrbitalLoader } from "@/components/ui/OrbitalLoader";
import { EmptyState } from "@/components/ui/EmptyState";
import { BugInvestigationHeader } from "@/components/bug-investigation/bug-investigation-header";
import { RepositorySelector } from "@/components/bug-investigation/repository-selector";
import { ImpactSummary } from "@/components/bug-investigation/impact-summary";
import { ImpactGraph } from "@/components/bug-investigation/impact-graph";
import { AffectedModuleCard } from "@/components/bug-investigation/affected-module-card";
import { listRepositories } from "@/services/repository.service";
import { listIssues } from "@/services/issue.service";
import { getImpactAnalysis } from "@/services/impact-analysis.service";
import type { AffectedModule, GitHubIssue, ImpactAnalysis, Repository } from "@/types";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

export default function AffectedModulesPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [selectedRepoId, setSelectedRepoId] = useState("repomate-core");
  const [issues, setIssues] = useState<GitHubIssue[]>([]);
  const [selectedIssueId, setSelectedIssueId] = useState("issue-104");
  const [analysis, setAnalysis] = useState<ImpactAnalysis | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("mod-api");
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
    getImpactAnalysis(selectedIssueId)
      .then((data) => {
        if (cancelled) return;
        setAnalysis(data);
        if (data?.modules[0]) setSelectedModuleId(data.modules[0].id);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedIssueId]);

  const selectedModule: AffectedModule | undefined = analysis?.modules.find(
    (m) => m.id === selectedModuleId
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <BugInvestigationHeader
        title="Affected Modules"
        description="Visualize direct and indirect module impact across the repository dependency graph."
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
                aria-label="Select issue"
              >
                {issues.map((issue) => (
                  <option key={issue.id} value={issue.id}>
                    #{issue.number} · {issue.title.slice(0, 36)}
                  </option>
                ))}
              </select>
            </div>
            <Link href="/fixes-testing">
              <Button variant="primary">
                Fixes & Testing
                <ArrowRight size={14} />
              </Button>
            </Link>
          </>
        }
      />

      {loading ? (
        <OrbitalLoader variant="subpage" message="Loading impact analysis..." />
      ) : !analysis ? (
        <EmptyState
          icon={<Network size={28} />}
          title="No impact analysis available"
          description="Select an investigated issue to view affected modules and dependency impact."
        />
      ) : (
        <>
          <ImpactSummary analysis={analysis} />

          <ImpactGraph
            nodes={analysis.graphNodes}
            edges={analysis.graphEdges}
            selectedNodeId={selectedModuleId}
            onSelectNode={setSelectedModuleId}
          />

          <div className={styles.grid2}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {analysis.modules.map((mod) => (
                <AffectedModuleCard
                  key={mod.id}
                  module={mod}
                  selected={mod.id === selectedModuleId}
                  onSelect={() => setSelectedModuleId(mod.id)}
                />
              ))}
            </div>

            {selectedModule && (
              <div className={styles.card} style={{ alignSelf: "start" }}>
                <h2 className={styles.cardTitle}>{selectedModule.name}</h2>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 12,
                    color: "var(--accent-mist)",
                    marginBottom: 14,
                  }}
                >
                  {selectedModule.filePath}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13 }}>
                  <div>
                    <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>
                      Why It Is Affected
                    </div>
                    <div style={{ color: "var(--text-secondary)" }}>
                      {selectedModule.whyAffected}
                    </div>
                  </div>

                  <div>
                    <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>
                      Related Functions
                    </div>
                    <div className={styles.labelList}>
                      {selectedModule.relatedFunctions.map((fn) => (
                        <span
                          key={fn}
                          className={styles.labelChip}
                          style={{ fontFamily: "var(--font-mono)" }}
                        >
                          {fn}()
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>
                      Related Dependencies
                    </div>
                    <div className={styles.labelList}>
                      {selectedModule.relatedDependencies.map((dep) => (
                        <span key={dep} className={styles.labelChip}>
                          {dep}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>
                      Supporting Evidence
                    </div>
                    <div style={{ color: "var(--text-secondary)" }}>
                      {selectedModule.evidence}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
