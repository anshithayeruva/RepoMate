"use client";

import React, { use, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  GitFork,
  List,
  Network,
  Package,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { StatCard } from "@/components/common/StatCard";
import { RepositoryHeader } from "@/components/repositories/RepositoryHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { getDependencyGraph } from "@/services/dependency.service";
import { getRepositoryById } from "@/services/repository.service";
import type {
  DependencyGraph,
  DependencyNode,
  DependencyNodeLayer,
  Repository,
} from "@/types";
import styles from "./page.module.css";

const LAYER_COLORS: Record<DependencyNodeLayer, string> = {
  ui: "#A8BEDC",
  feature: "#6F91C2",
  service: "#7F9FC4",
  domain: "#8FA9CC",
  infra: "#4F6F9C",
  external: "#C4A77C",
};

export default function DependenciesPage({
  params,
}: {
  params: Promise<{ repoId: string }>;
}) {
  const { repoId } = use(params);
  const [repository, setRepository] = useState<Repository | null>(null);
  const [graph, setGraph] = useState<DependencyGraph | null>(null);
  const [selectedId, setSelectedId] = useState<string>("pipeline");
  const [layerFilter, setLayerFilter] = useState<"all" | DependencyNodeLayer>("all");
  const [onlyCircular, setOnlyCircular] = useState(false);
  const [viewMode, setViewMode] = useState<"graph" | "table">("graph");
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let active = true;
    Promise.all([getRepositoryById(repoId), getDependencyGraph(repoId)]).then(
      ([repo, depGraph]) => {
        if (!active) return;
        setRepository(repo);
        setGraph(depGraph);
      }
    );
    return () => {
      active = false;
    };
  }, [repoId]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, DependencyNode>();
    graph?.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [graph]);

  const visibleNodes = useMemo(() => {
    if (!graph) return [];
    return graph.nodes.filter((node) => {
      if (layerFilter !== "all" && node.layer !== layerFilter) return false;
      if (onlyCircular && !node.isCircular) return false;
      return true;
    });
  }, [graph, layerFilter, onlyCircular]);

  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const visibleEdges = useMemo(() => {
    if (!graph) return [];
    return graph.edges.filter(
      (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)
    );
  }, [graph, visibleNodeIds]);

  const selectedNode = nodeMap.get(selectedId) ?? null;

  const incomingEdges = useMemo(
    () => (graph ? graph.edges.filter((e) => e.target === selectedId) : []),
    [graph, selectedId]
  );

  const outgoingEdges = useMemo(
    () => (graph ? graph.edges.filter((e) => e.source === selectedId) : []),
    [graph, selectedId]
  );

  if (!repository || !graph) {
    return (
      <div className="pageContainer">
        <p className="pageSubtitle">Loading dependency graph...</p>
      </div>
    );
  }

  return (
    <div className="pageContainer">
      <RepositoryHeader repository={repository} />

      <div className="statsGrid">
        <StatCard
          label="Graph Nodes"
          value={graph.totalNodes}
          meta="Modules & packages"
          icon={<Network size={16} />}
        />
        <StatCard
          label="Import Edges"
          value={graph.totalEdges}
          meta={`Max dependency depth ${graph.maxDepth}`}
          icon={<GitFork size={16} />}
        />
        <StatCard
          label="Circular Cycles"
          value={graph.circularCycles.length}
          meta={graph.circularCycles.length > 0 ? "Review recommended" : "Clean DAG"}
          metaTone={graph.circularCycles.length > 0 ? "warning" : "positive"}
          icon={<AlertTriangle size={16} />}
        />
        <StatCard
          label="External Packages"
          value={graph.externalPackages}
          meta="Runtime & parser dependencies"
          icon={<Package size={16} />}
        />
      </div>

      <div className={styles.layout}>
        <Card>
          <div className={styles.toolbar}>
            <div className={styles.filterGroup}>
              <select
                className={styles.select}
                value={layerFilter}
                onChange={(e) => setLayerFilter(e.target.value as "all" | DependencyNodeLayer)}
              >
                <option value="all">All Layers</option>
                <option value="ui">UI / API Entry</option>
                <option value="feature">Feature</option>
                <option value="service">Service</option>
                <option value="domain">Domain</option>
                <option value="infra">Infrastructure</option>
                <option value="external">External</option>
              </select>

              <Button
                size="sm"
                variant={onlyCircular ? "danger" : "secondary"}
                onClick={() => setOnlyCircular((v) => !v)}
              >
                <AlertTriangle size={13} />
                {onlyCircular ? "Showing Cycles Only" : "Highlight Cycles"}
              </Button>
            </div>

            <div className={styles.filterGroup}>
              {viewMode === "graph" && (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(2))))}
                    aria-label="Zoom out"
                  >
                    <ZoomOut size={14} />
                  </Button>
                  <span style={{ fontSize: 11.5, color: "var(--text-muted)", minWidth: 38, textAlign: "center" }}>
                    {Math.round(zoom * 100)}%
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                    aria-label="Zoom in"
                  >
                    <ZoomIn size={14} />
                  </Button>
                </>
              )}

              <Button
                size="sm"
                variant={viewMode === "graph" ? "primary" : "secondary"}
                onClick={() => setViewMode("graph")}
              >
                <Network size={13} />
                Graph
              </Button>
              <Button
                size="sm"
                variant={viewMode === "table" ? "primary" : "secondary"}
                onClick={() => setViewMode("table")}
              >
                <List size={13} />
                Table
              </Button>
            </div>
          </div>

          {viewMode === "graph" ? (
            <>
              <div className={styles.canvasWrap}>
                <svg
                  className={styles.svg}
                  viewBox="0 0 1060 470"
                  role="img"
                  aria-label="Repository dependency graph"
                >
                  <defs>
                    <marker
                      id="arrow-default"
                      viewBox="0 0 10 10"
                      refX="10"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#4F6F9C" />
                    </marker>
                    <marker
                      id="arrow-cycle"
                      viewBox="0 0 10 10"
                      refX="10"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#C77E88" />
                    </marker>
                  </defs>

                  <g transform={`translate(${530 * (1 - zoom)}, ${235 * (1 - zoom)}) scale(${zoom})`}>
                    {visibleEdges.map((edge) => {
                      const source = nodeMap.get(edge.source);
                      const target = nodeMap.get(edge.target);
                      if (!source || !target) return null;

                      const isConnected =
                        edge.source === selectedId || edge.target === selectedId;
                      const stroke = edge.isCircular
                        ? "#C77E88"
                        : isConnected
                        ? "#A8BEDC"
                        : "#354B69";

                      const midX = (source.x + target.x) / 2;
                      const midY = (source.y + target.y) / 2 + (edge.isCircular ? -26 : 0);

                      return (
                        <path
                          key={edge.id}
                          d={`M ${source.x} ${source.y} Q ${midX} ${midY} ${target.x} ${target.y}`}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={isConnected ? 2.2 : 1.4}
                          strokeDasharray={edge.kind === "type-import" ? "5 4" : undefined}
                          opacity={isConnected || !selectedId || edge.isCircular ? 0.92 : 0.35}
                          markerEnd={edge.isCircular ? "url(#arrow-cycle)" : "url(#arrow-default)"}
                        />
                      );
                    })}

                    {visibleNodes.map((node) => {
                      const isSelected = node.id === selectedId;
                      const color = LAYER_COLORS[node.layer];
                      const w = 148;
                      const h = 44;

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x - w / 2}, ${node.y - h / 2})`}
                          style={{ cursor: "pointer" }}
                          onClick={() => setSelectedId(node.id)}
                        >
                          <rect
                            width={w}
                            height={h}
                            rx={9}
                            fill={isSelected ? "#263E5D" : "#142238"}
                            stroke={
                              node.isCircular
                                ? "#C77E88"
                                : isSelected
                                ? "#A8BEDC"
                                : "#26364C"
                            }
                            strokeWidth={isSelected ? 2 : 1.2}
                          />
                          <circle cx={15} cy={h / 2} r={4.5} fill={color} />
                          <text
                            x={27}
                            y={19}
                            fill="#E7EDF7"
                            fontSize={11.5}
                            fontFamily="JetBrains Mono, monospace"
                            fontWeight={600}
                          >
                            {node.label.length > 16
                              ? `${node.label.slice(0, 15)}…`
                              : node.label}
                          </text>
                          <text
                            x={27}
                            y={33}
                            fill="#A8B6CA"
                            fontSize={9.5}
                            fontFamily="Inter, sans-serif"
                          >
                            {node.layer} · in:{node.inDegree} out:{node.outDegree}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>
              <div className={styles.legend}>
                {Object.entries(LAYER_COLORS).map(([layer, color]) => (
                  <span key={layer} className={styles.legendItem}>
                    <span className={styles.legendDot} style={{ backgroundColor: color }} />
                    {layer}
                  </span>
                ))}
                <span className={styles.legendItem}>
                  <span className={styles.legendDot} style={{ backgroundColor: "#C77E88" }} />
                  circular cycle
                </span>
              </div>
            </>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Target</th>
                    <th>Kind</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEdges.map((edge) => (
                    <tr key={edge.id}>
                      <td>
                        <code>{nodeMap.get(edge.source)?.label ?? edge.source}</code>
                      </td>
                      <td>
                        <code>{nodeMap.get(edge.target)?.label ?? edge.target}</code>
                      </td>
                      <td>
                        <Badge tone="neutral">{edge.kind}</Badge>
                      </td>
                      <td>
                        {edge.isCircular ? (
                          <Badge tone="coral">Circular</Badge>
                        ) : (
                          <Badge tone="sage">Valid</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Node Inspector" subtitle="Click any node in the graph" />
          <div className={styles.inspectorBody}>
            {selectedNode ? (
              <>
                <div>
                  <h3 className={styles.nodeTitle}>{selectedNode.label}</h3>
                  <p className={styles.nodePath}>{selectedNode.path}</p>
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <Badge tone="mist">{selectedNode.layer}</Badge>
                  <Badge tone="neutral">{selectedNode.type}</Badge>
                  {selectedNode.isCircular && <Badge tone="coral">In Cycle</Badge>}
                </div>

                <div>
                  <p className={styles.sectionTitle}>Imports ({outgoingEdges.length})</p>
                  <div className={styles.edgeList}>
                    {outgoingEdges.length > 0 ? (
                      outgoingEdges.map((edge) => (
                        <button
                          key={edge.id}
                          type="button"
                          className={styles.edgeChip}
                          onClick={() => setSelectedId(edge.target)}
                        >
                          <span>{nodeMap.get(edge.target)?.label ?? edge.target}</span>
                          <Badge tone={edge.isCircular ? "coral" : "neutral"}>{edge.kind}</Badge>
                        </button>
                      ))
                    ) : (
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        Leaf node (no outgoing imports)
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <p className={styles.sectionTitle}>Imported By ({incomingEdges.length})</p>
                  <div className={styles.edgeList}>
                    {incomingEdges.length > 0 ? (
                      incomingEdges.map((edge) => (
                        <button
                          key={edge.id}
                          type="button"
                          className={styles.edgeChip}
                          onClick={() => setSelectedId(edge.source)}
                        >
                          <span>{nodeMap.get(edge.source)?.label ?? edge.source}</span>
                          <Badge tone={edge.isCircular ? "coral" : "neutral"}>{edge.kind}</Badge>
                        </button>
                      ))
                    ) : (
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        Entrypoint (no incoming imports)
                      </span>
                    )}
                  </div>
                </div>

                {graph.circularCycles.length > 0 && (
                  <div>
                    <p className={styles.sectionTitle}>Detected Cycles</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {graph.circularCycles.map((cycle, idx) => (
                        <div key={idx} className={styles.cycleBox}>
                          {cycle.join(" → ")}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                Select a node to inspect its dependency edges.
              </span>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
