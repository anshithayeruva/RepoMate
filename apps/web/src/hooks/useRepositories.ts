"use client";

import { useCallback, useEffect, useState } from "react";
import { connectRepository, listRepositories } from "@/services/repository.service";
import type { ConnectRepositoryInput, Repository } from "@/types";

export function useRepositories() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listRepositories();
      setRepositories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load repositories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addRepository = useCallback(async (input: ConnectRepositoryInput) => {
    const created = await connectRepository(input);
    setRepositories((prev) => [created, ...prev]);
    return created;
  }, []);

  return {
    repositories,
    loading,
    error,
    reload: load,
    addRepository,
  };
}
