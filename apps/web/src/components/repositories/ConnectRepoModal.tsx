"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { ConnectRepositoryInput } from "@/types";
import styles from "./ConnectRepoModal.module.css";

export interface ConnectRepoModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: ConnectRepositoryInput) => Promise<void>;
}

export function ConnectRepoModal({ open, onClose, onSubmit }: ConnectRepoModalProps) {
  const [url, setUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [provider, setProvider] = useState<"github" | "gitlab" | "local">("github");
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError("Please enter a repository URL or workspace path.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ url, branch, provider, visibility });
      setUrl("");
      setBranch("main");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect repository.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Connect Repository">
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="repo-url" className={styles.label}>
            Repository URL or Path
          </label>
          <input
            id="repo-url"
            className={styles.input}
            placeholder="https://github.com/org/repository"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoFocus
          />
          <p className={styles.hint}>
            In mock mode, this adds the repository locally and queues it for indexing.
          </p>
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="repo-provider" className={styles.label}>
              Provider
            </label>
            <select
              id="repo-provider"
              className={styles.select}
              value={provider}
              onChange={(e) =>
                setProvider(e.target.value as "github" | "gitlab" | "local")
              }
            >
              <option value="github">GitHub</option>
              <option value="gitlab">GitLab</option>
              <option value="local">Local Workspace</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="repo-branch" className={styles.label}>
              Default Branch
            </label>
            <input
              id="repo-branch"
              className={styles.input}
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="repo-visibility" className={styles.label}>
            Visibility
          </label>
          <select
            id="repo-visibility"
            className={styles.select}
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as "private" | "public")}
          >
            <option value="private">Private</option>
            <option value="public">Public</option>
          </select>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.footer}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Connecting..." : "Connect & Queue Index"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
