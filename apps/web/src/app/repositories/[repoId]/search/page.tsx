"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, FolderOpen, Search, Sparkles } from "lucide-react";
import { RepositoryHeader } from "@/components/repositories/RepositoryHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getRepositoryById } from "@/services/repository.service";
import { getSuggestedQueries, semanticCodeSearch } from "@/services/search.service";
import type { Repository, SemanticSearchResponse, SymbolKind } from "@/types";
import styles from "./page.module.css";

export default function SemanticSearchPage({
  params,
}: {
  params: Promise<{ repoId: string }>;
}) {
  const { repoId } = use(params);
  const [repository, setRepository] = useState<Repository | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [query, setQuery] = useState("How does the indexing pipeline parse files and store embeddings?");
  const [language, setLanguage] = useState("all");
  const [directory, setDirectory] = useState("all");
  const [symbolKind, setSymbolKind] = useState<"all" | SymbolKind>("all");
  const [searching, setSearching] = useState(false);
  const [response, setResponse] = useState<SemanticSearchResponse | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const runSearch = useCallback(
    async (
      nextQuery: string,
      opts?: { language?: string; directory?: string; symbolKind?: "all" | SymbolKind }
    ) => {
      const lang = opts?.language ?? language;
      const dir = opts?.directory ?? directory;
      const kind = opts?.symbolKind ?? symbolKind;

      setSearching(true);
      try {
        const res = await semanticCodeSearch(repoId, nextQuery, {
          languages: lang === "all" ? undefined : [lang],
          directories: dir === "all" ? undefined : [dir],
          symbolKinds: kind === "all" ? undefined : [kind],
        });
        setResponse(res);
      } finally {
        setSearching(false);
      }
    },
    [repoId, language, directory, symbolKind]
  );

  useEffect(() => {
    let active = true;
    Promise.all([getRepositoryById(repoId), getSuggestedQueries(repoId)]).then(
      ([repo, queries]) => {
        if (!active) return;
        setRepository(repo);
        setSuggestions(queries);
      }
    );
    void runSearch("How does the indexing pipeline parse files and store embeddings?");
    return () => {
      active = false;
    };
  }, [repoId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const handleCopy = async (id: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!repository) {
    return (
      <div className="pageContainer">
        <p className="pageSubtitle">Loading semantic code search...</p>
      </div>
    );
  }

  return (
    <div className="pageContainer">
      <RepositoryHeader repository={repository} />

      <div className={styles.searchPanel}>
        <form className={styles.searchForm} onSubmit={handleSubmit}>
          <div className={styles.inputWrap}>
            <Sparkles size={16} className={styles.inputIcon} />
            <input
              className={styles.searchInput}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask in natural language, e.g. 'Where are circular dependencies detected?'"
            />
          </div>
          <Button type="submit" variant="primary" size="lg" disabled={searching}>
            <Search size={15} />
            {searching ? "Searching..." : "Search Code"}
          </Button>
        </form>

        <div className={styles.suggestions}>
          <span className={styles.suggestLabel}>Try:</span>
          {suggestions.slice(0, 4).map((s) => (
            <button
              key={s}
              type="button"
              className={styles.suggestChip}
              onClick={() => {
                setQuery(s);
                void runSearch(s);
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.filtersRow}>
        <div className={styles.filterGroup}>
          <select
            className={styles.select}
            value={language}
            onChange={(e) => {
              const next = e.target.value;
              setLanguage(next);
              void runSearch(query, { language: next });
            }}
          >
            <option value="all">All Languages</option>
            <option value="TypeScript">TypeScript</option>
            <option value="Python">Python</option>
          </select>

          <select
            className={styles.select}
            value={directory}
            onChange={(e) => {
              const next = e.target.value;
              setDirectory(next);
              void runSearch(query, { directory: next });
            }}
          >
            <option value="all">All Directories</option>
            <option value="src/indexer">src/indexer</option>
            <option value="src/parser">src/parser</option>
            <option value="src/graph">src/graph</option>
            <option value="src/search">src/search</option>
            <option value="src/storage">src/storage</option>
          </select>

          <select
            className={styles.select}
            value={symbolKind}
            onChange={(e) => {
              const next = e.target.value as "all" | SymbolKind;
              setSymbolKind(next);
              void runSearch(query, { symbolKind: next });
            }}
          >
            <option value="all">All Symbol Types</option>
            <option value="class">Class</option>
            <option value="function">Function</option>
            <option value="service">Service</option>
          </select>
        </div>

        {response && (
          <span className={styles.metaText}>
            {response.totalMatches} semantic matches · {response.latencyMs}ms (mock retrieval)
          </span>
        )}
      </div>

      {response && response.results.length === 0 ? (
        <EmptyState
          icon={<Search size={20} />}
          title="No semantic matches"
          description="Try broadening your language, directory, or symbol type filters."
        />
      ) : (
        <div className={styles.resultsList}>
          {response?.results.map((item) => {
            const pct = Math.round(item.score * 100);
            const scoreTone = pct >= 90 ? "sage" : pct >= 80 ? "mist" : "neutral";
            return (
              <div key={item.id} className={styles.resultCard}>
                <div className={styles.resultHeader}>
                  <div>
                    <h3 className={styles.symbolTitle}>{item.symbolName}</h3>
                    <p className={styles.fileMeta}>
                      {item.filePath}:{item.lineStart}–{item.lineEnd} · {item.language}
                    </p>
                  </div>

                  <div className={styles.resultActions}>
                    <Badge tone={scoreTone}>{pct}% match</Badge>
                    <Badge tone="neutral">{item.symbolKind}</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy(item.id, item.snippet)}
                    >
                      {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                      {copiedId === item.id ? "Copied" : "Copy"}
                    </Button>
                    <Link href={`/repositories/${repoId}`}>
                      <Button variant="secondary" size="sm">
                        <FolderOpen size={13} />
                        Open
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className={styles.resultBody}>
                  <p className={styles.summary}>{item.summary}</p>
                  <p className={styles.reason}>Why it matched: {item.reason}</p>
                </div>

                <div className={styles.snippetWrap}>
                  <pre className={styles.snippet}>{item.snippet}</pre>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
