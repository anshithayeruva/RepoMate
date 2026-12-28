"use client";

import React from "react";
import { Search } from "lucide-react";
import styles from "./bug-investigation.module.css";

interface IssueFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  priorityFilter: string;
  onPriorityChange: (value: string) => void;
}

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "investigated", label: "Investigated" },
  { value: "closed", label: "Closed" },
];

const PRIORITY_OPTIONS = [
  { value: "all", label: "All Priorities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export function IssueFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
}: IssueFiltersProps) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.searchBox}>
        <Search size={15} color="var(--text-muted)" />
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Search issues by #number, title, or label..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className={styles.filterGroup}>
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onStatusChange(opt.value)}
            className={`${styles.filterPill} ${
              statusFilter === opt.value ? styles.filterPillActive : ""
            }`}
          >
            {opt.label}
          </button>
        ))}

        <div className={styles.selectWrapper} style={{ height: 32 }}>
          <select
            className={styles.select}
            value={priorityFilter}
            onChange={(e) => onPriorityChange(e.target.value)}
            aria-label="Filter by priority"
          >
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
