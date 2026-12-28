import React from "react";
import { clamp } from "@/lib/format";
import styles from "./ProgressBar.module.css";

export interface ProgressBarProps {
  value: number;
  tone?: "mist" | "sage" | "coral" | "amber";
  height?: number;
}

export function ProgressBar({ value, tone = "mist", height }: ProgressBarProps) {
  const pct = clamp(value, 0, 100);
  return (
    <div className={styles.track} style={height ? { height } : undefined}>
      <div className={`${styles.fill} ${styles[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
