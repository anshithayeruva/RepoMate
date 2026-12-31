import React from "react";
import styles from "./Skeleton.module.css";

interface OrbitalLoaderProps {
  message?: string;
  variant?: "main" | "subpage";
}

export function OrbitalLoader({
  message = "Loading...",
  variant = "main",
}: OrbitalLoaderProps) {
  if (variant === "subpage") {
    return (
      <div className={styles.subpageWrap} aria-busy="true" aria-label={message}>
        <div className={styles.subpageRing} />
        <span>{message}</span>
      </div>
    );
  }

  return (
    <div className={styles.loaderWrap} aria-busy="true" aria-label={message}>
      <div className={styles.brandRow}>
        <span style={{ color: "var(--accent-sage)" }}>&gt;_</span>
        <span>REPOMATE</span>
      </div>
      <div className={styles.track}>
        <div className={styles.bar} />
      </div>
      <div className={styles.statusText}>{message}</div>
    </div>
  );
}
