"use client";

import React, { use, useEffect, useMemo, useState } from "react";
import { Activity, Boxes, Code2, Layers3 } from "lucide-react";
import { ProgressBar } from "@/components/common/ProgressBar";
import { StatCard } from "@/components/common/StatCard";
import { RepositoryHeader } from "@/components/repositories/RepositoryHeader";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatNumber, getComplexityLevel } from "@/lib/format";
import { getRepositoryById } from "@/services/repository.service";
import { getStructureAnalysis } from "@/services/structure.service";
import type { CodeSymbol, Repository, StructureAnalysis, SymbolKind } from "@/types";
import styles from "./page.module.css";

export default function StructurePage({
  params,
}: {
  params: Promise<{ repoId: string }>;
}) {
  const { repoId } = use(params);
  const [repository, setRepository] = useState<Repository | null>(null);
  const [analysis, setAnalysis] = useState<StructureAnalysis | null>(null);
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<"all" | SymbolKind>("all");
  const [search, setSearch] = useState("");
  const [activeSymbol, setActiveSymbol] = useState<CodeSymbol | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getRepositoryById(repoId), getStructureAnalysis(repoId)]).then(
      ([repo, struct]) => {
        if (!active) return;
        setRepository(repo);
        setAnalysis(struct);
        if (struct.symbols.length > 0) setActiveSymbol(struct.symbols[0]);
      }
    );
    return () => {
      active = false;
    };
  }, [repoId]);

  const maxSymbolCount = useMemo(() => {
    if (!analysis) return 1;
    return Math.max(1, ...analysis.symbolBreakdown.map((b) => b.count));
  }, [analysis]);

  const filteredSymbols = useMemo(() => {
    if (!analysis) return [];
    const q = search.trim().toLowerCase();
    return analysis.symbols.filter((sym) => {
      if (selectedModule !== "all" && sym.module !== selectedModule) return false;
      if (kindFilter !== "all" && sym.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        sym.name.toLowerCase().includes(q) ||
        sym.filePath.toLowerCase().includes(q) ||
        sym.description.toLowerCase().includes(q)
      );
    });
  }, [analysis, selectedModule, kindFilter, search]);

  if (!repository || !analysis) {
    return (
      <div className="pageContainer">
        <p className="pageSubtitle">Loading code structure analysis...</p>
      </div>
    );
  }

  return (
    <div className="pageContainer">
      <RepositoryHeader repository={repository} />

      <div className="statsGrid">
        <StatCard
          label="Detected Modules"
          value={analysis.totalModules}
          meta={`${analysis.totalFiles} analyzed source files`}
          icon={<Boxes size={16} />}
        />
        <StatCard
          label="AST Symbols"
          value={formatNumber(analysis.totalSymbols)}
          meta={`${formatNumber(analysis.totalLines)} lines parsed`}
          icon={<Layers3 size={16} />}
        />
        <StatCard
          label="Average Complexity"
          value={analysis.averageComplexity.toFixed(1)}
          meta="Cyclomatic score per module"
          icon={<Activity size={16} />}
        />
        <StatCard
          label="Complexity Hotspots"
          value={analysis.highComplexityCount}
          meta="Symbols above threshold (>10)"
          metaTone={analysis.highComplexityCount > 0 ? "warning" : "positive"}
          icon={<Code2 size={16} />}
        />
      </div>

      <div className="twoColGrid">
        <Card>
          <CardHeader title="Language Distribution" subtitle="By lines of code" />
          <div style={{ padding: "16px 18px" }}>
            <div className={styles.langBar}>
              {analysis.languages.map((lang) => (
                <div
                  key={lang.language}
                  style={{ width: `${lang.percentage}%`, backgroundColor: lang.color }}
                />
              ))}
            </div>
            <div className={styles.langList}>
              {analysis.languages.map((lang) => (
                <div key={lang.language} className={styles.langRow}>
                  <span className={styles.langLeft}>
                    <span className={styles.dot} style={{ backgroundColor: lang.color }} />
                    {lang.language}
                  </span>
                  <span className={styles.langRight}>
                    {lang.percentage}% · {lang.files} files · {formatNumber(lang.lines)} LOC
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Symbol Breakdown" subtitle="AST node classification" />
          <div style={{ padding: "16px 18px" }}>
            <div className={styles.breakdownList}>
              {analysis.symbolBreakdown.map((item) => (
                <div key={item.kind} className={styles.breakdownRow}>
                  <span className={styles.breakdownLabel}>{item.kind}</span>
                  <ProgressBar
                    value={(item.count / maxSymbolCount) * 100}
                    tone={item.kind === "function" ? "mist" : "sage"}
                  />
                  <span className={styles.breakdownCount}>{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div>
        <h2 style={{ fontSize: 15, margin: "0 0 12px", color: "var(--text-primary)" }}>
          Module Architecture Breakdown
        </h2>
        <div className={styles.modulesGrid}>
          {analysis.modules.map((mod) => {
            const isSelected = selectedModule === mod.name;
            const tone =
              mod.health === "clean" ? "sage" : mod.health === "attention" ? "amber" : "coral";
            return (
              <button
                key={mod.id}
                type="button"
                className={`${styles.moduleCard} ${isSelected ? styles.moduleActive : ""}`}
                onClick={() => setSelectedModule(isSelected ? "all" : mod.name)}
              >
                <div className={styles.moduleTop}>
                  <h3 className={styles.moduleName}>{mod.path}</h3>
                  <Badge tone={tone}>{mod.health}</Badge>
                </div>
                <p className={styles.moduleRole}>{mod.role}</p>
                <div className={styles.moduleMetrics}>
                  <span>{mod.files} files</span>
                  <span>{mod.symbols} symbols</span>
                  <span>avg cx {mod.avgComplexity}</span>
                  <span>max {mod.maxComplexity}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <Card>
        <CardHeader
          title="AST Symbol Explorer"
          subtitle={
            selectedModule === "all"
              ? `Showing ${filteredSymbols.length} symbols across all modules`
              : `Filtered to module "${selectedModule}" (${filteredSymbols.length} symbols)`
          }
        />
        <div className={styles.toolbar}>
          <input
            className={styles.searchInput}
            placeholder="Filter symbols by name, path, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={styles.select}
            value={selectedModule}
            onChange={(e) => setSelectedModule(e.target.value)}
          >
            <option value="all">All Modules</option>
            {analysis.modules.map((m) => (
              <option key={m.id} value={m.name}>
                {m.path}
              </option>
            ))}
          </select>
          <select
            className={styles.select}
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as "all" | SymbolKind)}
          >
            <option value="all">All Kinds</option>
            <option value="class">Class</option>
            <option value="function">Function</option>
            <option value="service">Service</option>
            <option value="interface">Interface</option>
          </select>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Kind</th>
                <th>File</th>
                <th>Lines</th>
                <th>Complexity</th>
                <th>Refs</th>
              </tr>
            </thead>
            <tbody>
              {filteredSymbols.map((sym) => {
                const level = getComplexityLevel(sym.complexity);
                const cxTone = level === "low" ? "sage" : level === "medium" ? "amber" : "coral";
                const isActive = activeSymbol?.id === sym.id;
                return (
                  <tr
                    key={sym.id}
                    className={isActive ? styles.rowSelected : undefined}
                    style={{ cursor: "pointer" }}
                    onClick={() => setActiveSymbol(sym)}
                  >
                    <td>
                      <div className={styles.symbolName}>{sym.name}</div>
                      <div className={styles.symbolSig}>{sym.signature}</div>
                    </td>
                    <td>
                      <Badge tone="neutral">{sym.kind}</Badge>
                    </td>
                    <td>
                      <code>{sym.filePath}</code>
                    </td>
                    <td>
                      {sym.lineStart}–{sym.lineEnd}
                    </td>
                    <td>
                      <Badge tone={cxTone}>{sym.complexity}</Badge>
                    </td>
                    <td>{sym.referencesCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {activeSymbol && (
          <div className={styles.inspector}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className={styles.symbolName}>{activeSymbol.name}</span>
              <Badge tone="mist">{activeSymbol.kind}</Badge>
              <Badge tone="neutral">{activeSymbol.exported ? "exported" : "internal"}</Badge>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
              {activeSymbol.description}
            </p>
            <span style={{ fontSize: 12, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
              {activeSymbol.filePath} (lines {activeSymbol.lineStart}–{activeSymbol.lineEnd}) ·{" "}
              {activeSymbol.referencesCount} references
            </span>
          </div>
        )}
      </Card>
    </div>
  );
}
