"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import styles from "./ExpandableSection.module.css";

export interface ExpandableSectionProps {
  title: string;
  meta?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function ExpandableSection({
  title,
  meta,
  defaultOpen = false,
  children,
}: ExpandableSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className={styles.triggerLeft}>
          {open ? (
            <ChevronDown size={15} color="var(--accent-secondary)" />
          ) : (
            <ChevronRight size={15} color="var(--text-muted)" />
          )}
          <span className={styles.title}>{title}</span>
        </span>
        {meta && <span className={styles.meta}>{meta}</span>}
      </button>
      {open && <div className={styles.body}>{children}</div>}
    </div>
  );
}
