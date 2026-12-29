"use client";

import React from "react";
import { Network } from "lucide-react";
import type { ImpactGraphEdge, ImpactGraphNode } from "@/types";
import styles from "./bug-investigation.module.css";

interface ImpactGraphProps {
  nodes: ImpactGraphNode[];
  edges: ImpactGraphEdge[];
  selectedNodeId?: string;
  onSelectNode: (nodeId: string) => void;
}

export function ImpactGraph({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
}: ImpactGraphProps) {
  // Position nodes in a clean left-to-right layered layout
  const width = 760;
  const height = 280;
  const positions = new Map<string, { x: number; y: number }>();

  nodes.forEach((node, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 130 + col * 240;
    const y = 85 + row * 120;
    positions.set(node.id, { x, y });
  });

  const getStroke = (level: ImpactGraphNode["impactLevel"]) => {
    if (level === "high") return "#C77E88";
    if (level === "medium") return "#C4A77C";
    return "#7F9FC4";
  };

  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>
        <Network size={16} color="var(--accent-mist)" />
        Dependency & Impact Graph
      </h2>

      <div className={styles.graphCanvas}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "auto", minHeight: 280, display: "block" }}
          role="img"
          aria-label="Affected modules dependency graph"
        >
          <defs>
            <marker
              id="impact-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#8191AA" />
            </marker>
          </defs>

          {edges.map((edge) => {
            const from = positions.get(edge.source);
            const to = positions.get(edge.target);
            if (!from || !to) return null;
            return (
              <g key={edge.id}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="#354B69"
                  strokeWidth={1.8}
                  markerEnd="url(#impact-arrow)"
                />
                <text
                  x={(from.x + to.x) / 2}
                  y={(from.y + to.y) / 2 - 6}
                  fill="#A8B6CA"
                  fontSize={10}
                  textAnchor="middle"
                >
                  {edge.relationship}
                </text>
              </g>
            );
          })}

          {nodes.map((node) => {
            const pos = positions.get(node.id);
            if (!pos) return null;
            const isSelected = selectedNodeId === node.id;
            const stroke = getStroke(node.impactLevel);

            return (
              <g
                key={node.id}
                onClick={() => onSelectNode(node.id)}
                style={{ cursor: "pointer" }}
              >
                <rect
                  x={pos.x - 86}
                  y={pos.y - 26}
                  width={172}
                  height={52}
                  rx={10}
                  fill={isSelected ? "#263E5D" : "#142238"}
                  stroke={isSelected ? "#E7EDF7" : stroke}
                  strokeWidth={isSelected ? 2 : 1.5}
                />
                <text
                  x={pos.x}
                  y={pos.y - 3}
                  fill="#E7EDF7"
                  fontSize={12}
                  fontWeight={600}
                  textAnchor="middle"
                >
                  {node.label}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 14}
                  fill={stroke}
                  fontSize={10}
                  textAnchor="middle"
                >
                  {node.isRootCause ? "ROOT CAUSE" : `${node.impactLevel.toUpperCase()} IMPACT`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
