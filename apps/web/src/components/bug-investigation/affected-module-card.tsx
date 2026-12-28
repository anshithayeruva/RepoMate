"use client";

import React from "react";
import type { AffectedModule } from "@/types";
import styles from "./bug-investigation.module.css";

interface AffectedModuleCardProps {
  module: AffectedModule;
  selected: boolean;
  onSelect: () => void;
}

export function AffectedModuleCard({
  module,
  selected,
  onSelect,
}: AffectedModuleCardProps) {
  const impactClass =
    module.impactLevel === "high"
      ? styles.badgeHigh
      : module.impactLevel === "medium"
      ? styles.badgeMedium
      : styles.badgeLow;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={styles.card}
      style={{
        textAlign: "left",
        width: "100%",
        borderColor: selected ? "var(--accent-mist)" : "var(--border)",
        background: selected ? "var(--bg-elevated)" : "var(--bg-card)",
        transition: "all var(--transition-fast)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 6,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
          {module.name}
        </span>
        <span className={`${styles.badge} ${impactClass}`}>
          {module.impactLevel} impact
        </span>
      </div>

      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          color: "var(--accent-mist)",
          marginBottom: 8,
        }}
      >
        {module.filePath}
      </div>

      <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-secondary)" }}>
        {module.description}
      </p>
    </button>
  );
}
