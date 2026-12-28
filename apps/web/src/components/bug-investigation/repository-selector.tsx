"use client";

import React from "react";
import { FolderGit2 } from "lucide-react";
import type { Repository } from "@/types";
import styles from "./bug-investigation.module.css";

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
  return (
    <div className={styles.selectWrapper}>
      <FolderGit2 size={15} color="var(--accent-sage)" />
      <span className={styles.selectLabel}>Repository</span>
      <select
        className={styles.select}
        value={selectedRepoId}
        onChange={(e) => onChange(e.target.value)}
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
