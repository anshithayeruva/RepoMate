"use client";

import React from "react";
import { Clock } from "lucide-react";
import type { TimelineEvent } from "@/types";
import styles from "./bug-investigation.module.css";

interface InvestigationTimelineProps {
  events: TimelineEvent[];
}

export function InvestigationTimeline({ events }: InvestigationTimelineProps) {
  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>
        <Clock size={16} color="var(--accent-sage)" />
        Investigation Timeline
      </h2>

      {events.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          No timeline events recorded yet. Start the investigation to stream events.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {events.map((ev) => (
            <div
              key={ev.id}
              style={{
                paddingLeft: 12,
                borderLeft: `2px solid ${
                  ev.type === "success"
                    ? "var(--accent-mist)"
                    : ev.type === "error"
                    ? "var(--accent-blush)"
                    : ev.type === "warning"
                    ? "var(--accent-amber)"
                    : "var(--border-strong)"
                }`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <span>{ev.title}</span>
                <span style={{ fontSize: 11.5, color: "var(--text-muted)", fontWeight: 400 }}>
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p style={{ margin: "4px 0 0 0", fontSize: 12.5, color: "var(--text-secondary)" }}>
                {ev.detail}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
