import React from "react";
import styles from "./Badge.module.css";

export type BadgeTone = "neutral" | "mist" | "sage" | "amber" | "coral";

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  pulse = false,
  className = "",
}: BadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]} ${className}`.trim()}>
      {dot && <span className={`${styles.dot} ${pulse ? "pulseDot" : ""}`} />}
      {children}
    </span>
  );
}
