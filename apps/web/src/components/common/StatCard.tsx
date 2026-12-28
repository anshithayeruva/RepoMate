import React from "react";
import styles from "./StatCard.module.css";

export interface StatCardProps {
  label: string;
  value: string | number;
  meta?: string;
  metaTone?: "default" | "positive" | "warning";
  icon?: React.ReactNode;
}

export function StatCard({
  label,
  value,
  meta,
  metaTone = "default",
  icon,
}: StatCardProps) {
  return (
    <div className={styles.statCard}>
      <div className={styles.top}>
        <span className={styles.label}>{label}</span>
        {icon && <div className={styles.iconWrap}>{icon}</div>}
      </div>
      <div className={styles.value}>{value}</div>
      {meta && (
        <div
          className={`${styles.meta} ${
            metaTone === "positive"
              ? styles.positive
              : metaTone === "warning"
              ? styles.warning
              : ""
          }`}
        >
          {meta}
        </div>
      )}
    </div>
  );
}
