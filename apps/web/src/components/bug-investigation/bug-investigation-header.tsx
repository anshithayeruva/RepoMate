"use client";

import React from "react";
import styles from "./bug-investigation.module.css";

interface BugInvestigationHeaderProps {
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export function BugInvestigationHeader({
  title,
  description,
  actions,
}: BugInvestigationHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headerTitleGroup}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{description}</p>
      </div>
      {actions && <div className={styles.headerActions}>{actions}</div>}
    </header>
  );
}
