"use client";

import React from "react";
import styles from "@/components/bug-investigation/bug-investigation.module.css";

interface AgentStatusBadgeProps {
  status: string;
}

export function AgentStatusBadge({ status }: AgentStatusBadgeProps) {
  const normalized = status.toLowerCase();
  const cls =
    normalized === "completed" || normalized === "online"
      ? styles.badgeCompleted
      : normalized === "working" || normalized === "running" || normalized === "busy"
      ? styles.badgeInProgress
      : normalized === "failed" || normalized === "offline"
      ? styles.badgeFailed
      : normalized === "waiting" || normalized === "degraded"
      ? styles.badgeWarning
      : styles.badgeNeutral;

  return <span className={`${styles.badge} ${cls}`}>{status}</span>;
}
