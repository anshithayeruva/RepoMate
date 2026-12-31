"use client";

import React, { useEffect } from "react";
import { FolderGit2 } from "lucide-react";
import type { Repository } from "@/types";
import styles from "./bug-investigation.module.css";

const SAVED_REPO_KEY = "repomate_selected_repo_id";

interface RepositorySelectorProps {
  repositories: Repository[];
  selectedRepoId: string;
  onChange: (repoId: string) => void;
  disabled?: boolean;
}

export function RepositorySelector({
  repositories,
  selectedRepoId,
  onChange,
  disabled = false,
}: RepositorySelectorProps) {
  useEffect(() => {
    if (typeof window === "undefined" || repositories.length === 0) return;
    const saved = localStorage.getItem(SAVED_REPO_KEY);
    if (saved && saved !== selectedRepoId && repositories.some((r) => r.id === saved)) {
      onChange(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repositories]);

  const handleChange = (repoId: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(SAVED_REPO_KEY, repoId);
    }
    onChange(repoId);
  };

  return (
    <div className={styles.selectWrapper}>
      <FolderGit2 size={15} color="var(--accent-sage)" />
      <span className={styles.selectLabel}>Repository</span>
      <select
        className={styles.select}
        value={selectedRepoId}
        onChange={(e) => handleChange(e.target.value)}
        disabled={disabled}
        aria-label="Select repository"
      >
        {repositories.length === 0 ? (
          <option value="repomate-core">anshithayeruva/RepoMate</option>
        ) : (
          repositories.map((repo) => (
            <option key={repo.id} value={repo.id}>
              {repo.fullName || repo.name}
            </option>
          ))
        )}
      </select>
    </div>
  );
}
