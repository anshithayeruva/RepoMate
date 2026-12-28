import type {
  DependencyGraph,
  FileContentResult,
  FileTreeNode,
  IndexingRunSummary,
  IndexingStatus,
  Repository,
  SemanticSearchResult,
  StructureAnalysis,
} from "@/types";

/**
 * TEMPORARY MOCK DATA for Module 1 – Repositories.
 * Remove or bypass once backend endpoints are agreed and NEXT_PUBLIC_USE_MOCK_DATA=false.
 */

export const MOCK_REPOSITORIES: Repository[] = [
  {
    id: "repomate-core",
    name: "repomate-core",
    fullName: "repomate-ai/repomate-core",
    description:
      "Core indexing engine, AST parsing pipeline, dependency analyzer, and vector embedding worker for RepoMate.",
    defaultBranch: "main",
    provider: "github",
    url: "https://github.com/repomate-ai/repomate-core",
    visibility: "private",
    status: "indexed",
    primaryLanguage: "TypeScript",
    languages: [
      { language: "TypeScript", percentage: 72, files: 148, lines: 28410, color: "#DCE7E8" },
      { language: "Python", percentage: 16, files: 29, lines: 6320, color: "#A9B9AE" },
      { language: "SQL", percentage: 7, files: 14, lines: 2760, color: "#9FB4C7" },
      { language: "YAML", percentage: 5, files: 11, lines: 1970, color: "#7D9094" },
    ],
    totalFiles: 202,
    totalLines: 39460,
    totalSymbols: 1284,
    totalChunks: 4820,
    dependencyCount: 418,
    circularDepsCount: 2,
    stars: 412,
    lastCommitSha: "a94f3c2",
    lastCommitMessage: "perf(indexer): parallelize tree-sitter AST extraction batches",
    lastIndexedAt: "2026-12-28T03:45:00.000Z",
    updatedAt: "2026-12-28T03:40:00.000Z",
  },
  {
    id: "atlas-payments-api",
    name: "atlas-payments-api",
    fullName: "acme-fintech/atlas-payments-api",
    description:
      "Multi-currency payment orchestration API handling checkout sessions, ledger postings, and webhook reconciliation.",
    defaultBranch: "main",
    provider: "github",
    url: "https://github.com/acme-fintech/atlas-payments-api",
    visibility: "private",
    status: "indexing",
    primaryLanguage: "TypeScript",
    languages: [
      { language: "TypeScript", percentage: 81, files: 196, lines: 34200, color: "#DCE7E8" },
      { language: "SQL", percentage: 12, files: 28, lines: 5060, color: "#9FB4C7" },
      { language: "JSON", percentage: 7, files: 18, lines: 2950, color: "#A9B9AE" },
    ],
    totalFiles: 242,
    totalLines: 42210,
    totalSymbols: 1510,
    totalChunks: 3412,
    dependencyCount: 512,
    circularDepsCount: 1,
    stars: 128,
    lastCommitSha: "f2d88b1",
    lastCommitMessage: "feat(ledger): enforce idempotency key validation on refund postings",
    lastIndexedAt: "2026-12-27T19:12:00.000Z",
    updatedAt: "2026-12-28T04:01:00.000Z",
  },
  {
    id: "nebula-search-worker",
    name: "nebula-search-worker",
    fullName: "acme-fintech/nebula-search-worker",
    description:
      "Distributed document chunking and hybrid BM25 + dense vector retrieval worker written in Python.",
    defaultBranch: "develop",
    provider: "gitlab",
    url: "https://gitlab.com/acme-fintech/nebula-search-worker",
    visibility: "private",
    status: "indexed",
    primaryLanguage: "Python",
    languages: [
      { language: "Python", percentage: 84, files: 76, lines: 18940, color: "#A9B9AE" },
      { language: "TypeScript", percentage: 10, files: 9, lines: 2250, color: "#DCE7E8" },
      { language: "YAML", percentage: 6, files: 7, lines: 1350, color: "#7D9094" },
    ],
    totalFiles: 92,
    totalLines: 22540,
    totalSymbols: 642,
    totalChunks: 2810,
    dependencyCount: 194,
    circularDepsCount: 0,
    stars: 67,
    lastCommitSha: "7b1c44e",
    lastCommitMessage: "fix(embedder): retry transient rate limits with jittered backoff",
    lastIndexedAt: "2026-12-27T11:20:00.000Z",
    updatedAt: "2026-12-27T11:05:00.000Z",
  },
  {
    id: "design-system-ui",
    name: "design-system-ui",
    fullName: "repomate-ai/design-system-ui",
    description:
      "Accessible React component library, CSS token system, and interactive visual primitives shared across web apps.",
    defaultBranch: "main",
    provider: "github",
    url: "https://github.com/repomate-ai/design-system-ui",
    visibility: "public",
    status: "indexed",
    primaryLanguage: "TypeScript",
    languages: [
      { language: "TypeScript", percentage: 68, files: 98, lines: 14120, color: "#DCE7E8" },
      { language: "CSS", percentage: 27, files: 54, lines: 5610, color: "#B9C9CB" },
      { language: "Markdown", percentage: 5, files: 14, lines: 1040, color: "#8FA1A3" },
    ],
    totalFiles: 166,
    totalLines: 20770,
    totalSymbols: 538,
    totalChunks: 1940,
    dependencyCount: 162,
    circularDepsCount: 0,
    stars: 893,
    lastCommitSha: "c19a07d",
    lastCommitMessage: "feat(drawer): add keyboard focus trap and escape dismissal",
    lastIndexedAt: "2026-12-26T16:40:00.000Z",
    updatedAt: "2026-12-26T16:30:00.000Z",
  },
  {
    id: "billing-webhooks",
    name: "billing-webhooks",
    fullName: "acme-fintech/billing-webhooks",
    description:
      "Event ingestion service verifying Stripe & internal billing signatures before dispatching retryable jobs.",
    defaultBranch: "main",
    provider: "github",
    url: "https://github.com/acme-fintech/billing-webhooks",
    visibility: "private",
    status: "error",
    primaryLanguage: "Go",
    languages: [
      { language: "Go", percentage: 88, files: 58, lines: 13200, color: "#8FB9BE" },
      { language: "YAML", percentage: 12, files: 12, lines: 1800, color: "#7D9094" },
    ],
    totalFiles: 70,
    totalLines: 15000,
    totalSymbols: 412,
    totalChunks: 1120,
    dependencyCount: 98,
    circularDepsCount: 0,
    stars: 34,
    lastCommitSha: "3e45f9a",
    lastCommitMessage: "chore(ci): bump go toolchain to 1.23 and tighten race detector",
    lastIndexedAt: "2026-12-25T08:15:00.000Z",
    updatedAt: "2026-12-27T22:50:00.000Z",
  },
];

export const MOCK_FILE_TREES: Record<string, FileTreeNode[]> = {
  "repomate-core": [
    {
      id: "dir-src",
      name: "src",
      path: "src",
      type: "directory",
      children: [
        {
          id: "dir-indexer",
          name: "indexer",
          path: "src/indexer",
          type: "directory",
          children: [
            {
              id: "file-pipeline",
              name: "pipeline.ts",
              path: "src/indexer/pipeline.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 12480,
              lines: 342,
              symbolCount: 11,
              indexed: true,
            },
            {
              id: "file-chunker",
              name: "chunker.ts",
              path: "src/indexer/chunker.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 8640,
              lines: 218,
              symbolCount: 7,
              indexed: true,
            },
            {
              id: "file-watcher",
              name: "watcher.ts",
              path: "src/indexer/watcher.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 5120,
              lines: 146,
              symbolCount: 5,
              indexed: true,
            },
          ],
        },
        {
          id: "dir-parser",
          name: "parser",
          path: "src/parser",
          type: "directory",
          children: [
            {
              id: "file-ast",
              name: "ast-extractor.ts",
              path: "src/parser/ast-extractor.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 16820,
              lines: 428,
              symbolCount: 14,
              indexed: true,
            },
            {
              id: "file-registry",
              name: "language-registry.ts",
              path: "src/parser/language-registry.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 4210,
              lines: 112,
              symbolCount: 4,
              indexed: true,
            },
          ],
        },
        {
          id: "dir-graph",
          name: "graph",
          path: "src/graph",
          type: "directory",
          children: [
            {
              id: "file-builder",
              name: "dependency-builder.ts",
              path: "src/graph/dependency-builder.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 14300,
              lines: 364,
              symbolCount: 9,
              indexed: true,
            },
            {
              id: "file-cycles",
              name: "cycle-detector.ts",
              path: "src/graph/cycle-detector.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 6380,
              lines: 174,
              symbolCount: 5,
              indexed: true,
            },
          ],
        },
        {
          id: "dir-search",
          name: "search",
          path: "src/search",
          type: "directory",
          children: [
            {
              id: "file-semantic",
              name: "semantic-retriever.ts",
              path: "src/search/semantic-retriever.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 11260,
              lines: 288,
              symbolCount: 8,
              indexed: true,
            },
            {
              id: "file-reranker",
              name: "reranker.py",
              path: "src/search/reranker.py",
              type: "file",
              language: "Python",
              sizeBytes: 7940,
              lines: 204,
              symbolCount: 6,
              indexed: true,
            },
          ],
        },
        {
          id: "dir-storage",
          name: "storage",
          path: "src/storage",
          type: "directory",
          children: [
            {
              id: "file-vector-store",
              name: "vector-store.ts",
              path: "src/storage/vector-store.ts",
              type: "file",
              language: "TypeScript",
              sizeBytes: 9840,
              lines: 248,
              symbolCount: 7,
              indexed: true,
            },
            {
              id: "file-schema",
              name: "migrations.sql",
              path: "src/storage/migrations.sql",
              type: "file",
              language: "SQL",
              sizeBytes: 4920,
              lines: 138,
              symbolCount: 3,
              indexed: true,
            },
          ],
        },
      ],
    },
    {
      id: "file-readme",
      name: "README.md",
      path: "README.md",
      type: "file",
      language: "Markdown",
      sizeBytes: 3820,
      lines: 96,
      symbolCount: 0,
      indexed: true,
    },
    {
      id: "file-pkg",
      name: "package.json",
      path: "package.json",
      type: "file",
      language: "JSON",
      sizeBytes: 2140,
      lines: 68,
      symbolCount: 0,
      indexed: true,
    },
  ],
};

export const MOCK_FILE_CONTENTS: Record<string, FileContentResult> = {
  "src/indexer/pipeline.ts": {
    path: "src/indexer/pipeline.ts",
    language: "TypeScript",
    lines: 42,
    sizeBytes: 12480,
    lastModified: "2026-12-28T03:40:00.000Z",
    symbols: ["IndexingPipeline", "runFullIndex", "emitProgress", "IndexJobConfig"],
    content: `import { AstExtractor } from "../parser/ast-extractor";
import { DependencyBuilder } from "../graph/dependency-builder";
import { SemanticChunker } from "./chunker";
import { VectorStore } from "../storage/vector-store";

export interface IndexJobConfig {
  repoId: string;
  branch: string;
  concurrency: number;
  incremental?: boolean;
}

export class IndexingPipeline {
  constructor(
    private readonly extractor: AstExtractor,
    private readonly graphBuilder: DependencyBuilder,
    private readonly chunker: SemanticChunker,
    private readonly vectorStore: VectorStore
  ) {}

  async runFullIndex(config: IndexJobConfig): Promise<{ chunks: number; symbols: number }> {
    const files = await this.scanWorkspaceFiles(config.repoId, config.branch);
    const parsed = await this.extractor.parseBatch(files, config.concurrency);

    // Build directed dependency graph and detect circular references
    const graph = this.graphBuilder.build(parsed);
    const chunks = await this.chunker.createSemanticChunks(parsed, graph);

    await this.vectorStore.upsertBatch(config.repoId, chunks);

    return {
      chunks: chunks.length,
      symbols: parsed.reduce((sum, file) => sum + file.symbols.length, 0),
    };
  }

  private async scanWorkspaceFiles(repoId: string, branch: string): Promise<string[]> {
    // Placeholder implementation aligned with repository scanner worker
    return [repoId, branch];
  }
}`,
  },
  "src/parser/ast-extractor.ts": {
    path: "src/parser/ast-extractor.ts",
    language: "TypeScript",
    lines: 36,
    sizeBytes: 16820,
    lastModified: "2026-12-27T21:14:00.000Z",
    symbols: ["AstExtractor", "parseBatch", "extractSymbols", "calculateComplexity"],
    content: `import { resolveLanguageParser } from "./language-registry";

export interface ExtractedSymbol {
  name: string;
  kind: "class" | "function" | "interface" | "type";
  lineStart: number;
  lineEnd: number;
  complexity: number;
}

export class AstExtractor {
  async parseBatch(filePaths: string[], concurrency = 8) {
    const results = [];
    for (let i = 0; i < filePaths.length; i += concurrency) {
      const slice = filePaths.slice(i, i + concurrency);
      const parsed = await Promise.all(slice.map((path) => this.parseSingle(path)));
      results.push(...parsed);
    }
    return results;
  }

  private async parseSingle(filePath: string) {
    const parser = resolveLanguageParser(filePath);
    const symbols = this.extractSymbols(parser, filePath);
    return { filePath, symbols };
  }

  private extractSymbols(_parser: unknown, _filePath: string): ExtractedSymbol[] {
    return [];
  }
}`,
  },
  "src/graph/dependency-builder.ts": {
    path: "src/graph/dependency-builder.ts",
    language: "TypeScript",
    lines: 32,
    sizeBytes: 14300,
    lastModified: "2026-12-27T18:02:00.000Z",
    symbols: ["DependencyBuilder", "build", "resolveModuleEdge"],
    content: `import { detectCycles } from "./cycle-detector";

export interface GraphEdge {
  source: string;
  target: string;
  kind: "import" | "type-import" | "dynamic";
}

export class DependencyBuilder {
  build(parsedFiles: Array<{ filePath: string; imports?: string[] }>) {
    const edges: GraphEdge[] = [];
    const nodes = new Set<string>();

    for (const file of parsedFiles) {
      nodes.add(file.filePath);
      for (const imp of file.imports ?? []) {
        edges.push({
          source: file.filePath,
          target: imp,
          kind: "import",
        });
      }
    }

    const circularCycles = detectCycles(Array.from(nodes), edges);
    return { nodes: Array.from(nodes), edges, circularCycles };
  }
}`,
  },
  "src/graph/cycle-detector.ts": {
    path: "src/graph/cycle-detector.ts",
    language: "TypeScript",
    lines: 30,
    sizeBytes: 6380,
    lastModified: "2026-12-26T14:55:00.000Z",
    symbols: ["detectCycles", "dfs"],
    content: `export function detectCycles(
  nodes: string[],
  edges: Array<{ source: string; target: string }>
): string[][] {
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const list = adjacency.get(edge.source) ?? [];
    list.push(edge.target);
    adjacency.set(edge.source, list);
  }

  const visited = new Set<string>();
  const stack = new Set<string>();
  const cycles: string[][] = [];

  function dfs(node: string, path: string[]) {
    visited.add(node);
    stack.add(node);
    for (const next of adjacency.get(node) ?? []) {
      if (stack.has(next)) {
        const start = path.indexOf(next);
        cycles.push([...path.slice(start), next]);
      } else if (!visited.has(next)) {
        dfs(next, [...path, next]);
      }
    }
    stack.delete(node);
  }

  nodes.forEach((n) => !visited.has(n) && dfs(n, [n]));
  return cycles;
}`,
  },
  "src/search/semantic-retriever.ts": {
    path: "src/search/semantic-retriever.ts",
    language: "TypeScript",
    lines: 29,
    sizeBytes: 11260,
    lastModified: "2026-12-28T01:12:00.000Z",
    symbols: ["SemanticRetriever", "search", "mergeHybridScores"],
    content: `import { VectorStore } from "../storage/vector-store";

export interface RetrievalQuery {
  repoId: string;
  query: string;
  topK?: number;
  minScore?: number;
}

export class SemanticRetriever {
  constructor(private readonly vectorStore: VectorStore) {}

  async search(input: RetrievalQuery) {
    const topK = input.topK ?? 12;
    const minScore = input.minScore ?? 0.62;
    const denseHits = await this.vectorStore.similaritySearch(input.repoId, input.query, topK * 2);

    return denseHits
      .filter((hit) => hit.score >= minScore)
      .slice(0, topK)
      .map((hit) => ({
        ...hit,
        reason: "High semantic alignment with AST symbol summary and docstring",
      }));
  }
}`,
  },
};

export const MOCK_INDEXING_STATUS: Record<string, IndexingStatus> = {
  "repomate-core": {
    repoId: "repomate-core",
    jobId: "job_8f31c2",
    state: "indexed",
    progress: 100,
    currentStage: "completed",
    startedAt: "2026-12-28T03:43:12.000Z",
    finishedAt: "2026-12-28T03:45:00.000Z",
    filesProcessed: 202,
    totalFiles: 202,
    symbolsExtracted: 1284,
    chunksGenerated: 4820,
    embeddingsStored: 4820,
    errorsCount: 0,
    warningsCount: 2,
    stages: [
      {
        key: "cloning",
        label: "Fetch Snapshot",
        description: "Synced commit a94f3c2 from origin/main",
        status: "completed",
        durationMs: 14200,
        itemsProcessed: 202,
        totalItems: 202,
      },
      {
        key: "scanning",
        label: "File Discovery",
        description: "Filtered binary, lock, and ignored paths",
        status: "completed",
        durationMs: 4800,
        itemsProcessed: 202,
        totalItems: 202,
      },
      {
        key: "parsing_ast",
        label: "AST Structure Parse",
        description: "Extracted classes, functions, interfaces, and complexity",
        status: "completed",
        durationMs: 31600,
        itemsProcessed: 1284,
        totalItems: 1284,
      },
      {
        key: "building_graph",
        label: "Dependency Graph",
        description: "Resolved internal/external edges and cycle checks",
        status: "completed",
        durationMs: 18900,
        itemsProcessed: 418,
        totalItems: 418,
      },
      {
        key: "embedding",
        label: "Vector Embeddings",
        description: "Chunked symbols and stored semantic embeddings",
        status: "completed",
        durationMs: 38500,
        itemsProcessed: 4820,
        totalItems: 4820,
      },
    ],
    logs: [
      {
        id: "log-1",
        timestamp: "03:43:26",
        level: "info",
        stage: "cloning",
        message: "Checked out commit a94f3c2 on branch main.",
      },
      {
        id: "log-2",
        timestamp: "03:43:31",
        level: "info",
        stage: "scanning",
        message: "Discovered 202 indexable source files (39,460 LOC).",
      },
      {
        id: "log-3",
        timestamp: "03:44:02",
        level: "warn",
        stage: "parsing_ast",
        message: "Skipped dynamic macro expansion in src/parser/language-registry.ts:88.",
      },
      {
        id: "log-4",
        timestamp: "03:44:21",
        level: "warn",
        stage: "building_graph",
        message: "Detected 2 circular dependency cycles across src/indexer and src/graph.",
      },
      {
        id: "log-5",
        timestamp: "03:45:00",
        level: "success",
        stage: "completed",
        message: "Indexing finished cleanly. 4,820 semantic chunks are searchable.",
      },
    ],
  },
  "atlas-payments-api": {
    repoId: "atlas-payments-api",
    jobId: "job_9a14e7",
    state: "indexing",
    progress: 68,
    currentStage: "embedding",
    startedAt: "2026-12-28T04:01:00.000Z",
    finishedAt: null,
    filesProcessed: 184,
    totalFiles: 242,
    symbolsExtracted: 1120,
    chunksGenerated: 3412,
    embeddingsStored: 2940,
    errorsCount: 0,
    warningsCount: 1,
    stages: [
      {
        key: "cloning",
        label: "Fetch Snapshot",
        description: "Synced commit f2d88b1 from origin/main",
        status: "completed",
        durationMs: 12100,
      },
      {
        key: "scanning",
        label: "File Discovery",
        description: "Discovered 242 indexable files",
        status: "completed",
        durationMs: 5200,
      },
      {
        key: "parsing_ast",
        label: "AST Structure Parse",
        description: "Extracted 1,510 code symbols",
        status: "completed",
        durationMs: 28400,
      },
      {
        key: "building_graph",
        label: "Dependency Graph",
        description: "Resolved 512 edges (1 cycle flagged)",
        status: "completed",
        durationMs: 15800,
      },
      {
        key: "embedding",
        label: "Vector Embeddings",
        description: "Embedding chunk batch 294 / 420...",
        status: "active",
        itemsProcessed: 2940,
        totalItems: 4200,
      },
    ],
    logs: [
      {
        id: "log-a1",
        timestamp: "04:01:12",
        level: "info",
        stage: "cloning",
        message: "Repository snapshot synced (f2d88b1).",
      },
      {
        id: "log-a2",
        timestamp: "04:02:01",
        level: "warn",
        stage: "building_graph",
        message: "Circular dependency detected between ledger.service.ts and refund.service.ts.",
      },
      {
        id: "log-a3",
        timestamp: "04:02:38",
        level: "info",
        stage: "embedding",
        message: "Upserted 2,940 / 4,200 semantic chunks into vector index.",
      },
    ],
  },
  "billing-webhooks": {
    repoId: "billing-webhooks",
    jobId: "job_7c09d1",
    state: "error",
    progress: 42,
    currentStage: "failed",
    startedAt: "2026-12-27T22:49:10.000Z",
    finishedAt: "2026-12-27T22:50:02.000Z",
    filesProcessed: 31,
    totalFiles: 70,
    symbolsExtracted: 194,
    chunksGenerated: 0,
    embeddingsStored: 0,
    errorsCount: 1,
    warningsCount: 0,
    stages: [
      {
        key: "cloning",
        label: "Fetch Snapshot",
        description: "Synced commit 3e45f9a",
        status: "completed",
        durationMs: 9200,
      },
      {
        key: "scanning",
        label: "File Discovery",
        description: "Discovered 70 Go source files",
        status: "completed",
        durationMs: 2100,
      },
      {
        key: "parsing_ast",
        label: "AST Structure Parse",
        description: "Parser timeout on generated protobuf file",
        status: "failed",
        durationMs: 40700,
      },
      {
        key: "building_graph",
        label: "Dependency Graph",
        description: "Waiting for AST parse completion",
        status: "pending",
      },
      {
        key: "embedding",
        label: "Vector Embeddings",
        description: "Waiting for dependency graph",
        status: "pending",
      },
    ],
    logs: [
      {
        id: "log-b1",
        timestamp: "22:50:02",
        level: "error",
        stage: "failed",
        message: "AST parse timed out on proto/billing_events.pb.go (exceeded 30s limit). Consider excluding *.pb.go.",
      },
    ],
  },
};

export const MOCK_INDEXING_HISTORY: IndexingRunSummary[] = [
  {
    jobId: "job_8f31c2",
    commitSha: "a94f3c2",
    branch: "main",
    trigger: "webhook",
    state: "indexed",
    startedAt: "2026-12-28T03:43:12.000Z",
    durationSec: 108,
    filesChanged: 14,
    chunksGenerated: 4820,
  },
  {
    jobId: "job_8e19b0",
    commitSha: "8d21e4b",
    branch: "main",
    trigger: "manual",
    state: "indexed",
    startedAt: "2026-12-26T18:22:05.000Z",
    durationSec: 94,
    filesChanged: 9,
    chunksGenerated: 4612,
  },
  {
    jobId: "job_8c02a9",
    commitSha: "5f90a1c",
    branch: "main",
    trigger: "scheduled",
    state: "indexed",
    startedAt: "2026-12-24T02:00:00.000Z",
    durationSec: 121,
    filesChanged: 28,
    chunksGenerated: 4480,
  },
  {
    jobId: "job_8b44f3",
    commitSha: "1a78d3e",
    branch: "main",
    trigger: "webhook",
    state: "error",
    startedAt: "2026-12-22T15:10:44.000Z",
    durationSec: 46,
    filesChanged: 4,
    chunksGenerated: 0,
  },
];

export const MOCK_STRUCTURE_ANALYSIS: StructureAnalysis = {
  repoId: "repomate-core",
  analyzedAt: "2026-12-28T03:44:02.000Z",
  totalModules: 6,
  totalFiles: 202,
  totalLines: 39460,
  totalSymbols: 1284,
  averageComplexity: 6.2,
  highComplexityCount: 7,
  languages: MOCK_REPOSITORIES[0].languages,
  symbolBreakdown: [
    { kind: "function", count: 482 },
    { kind: "class", count: 96 },
    { kind: "interface", count: 248 },
    { kind: "type", count: 194 },
    { kind: "service", count: 62 },
    { kind: "constant", count: 202 },
  ],
  modules: [
    {
      id: "mod-indexer",
      name: "indexer",
      path: "src/indexer",
      role: "Orchestrates repository ingestion, incremental file scanning, chunking, and pipeline progress.",
      files: 34,
      lines: 7840,
      symbols: 248,
      avgComplexity: 7.4,
      maxComplexity: 14,
      languages: ["TypeScript"],
      entrypoints: ["src/indexer/pipeline.ts", "src/indexer/watcher.ts"],
      health: "attention",
    },
    {
      id: "mod-parser",
      name: "parser",
      path: "src/parser",
      role: "Multi-language tree-sitter AST extraction, symbol normalization, and cyclomatic complexity scoring.",
      files: 42,
      lines: 9620,
      symbols: 312,
      avgComplexity: 8.6,
      maxComplexity: 16,
      languages: ["TypeScript", "Python"],
      entrypoints: ["src/parser/ast-extractor.ts", "src/parser/language-registry.ts"],
      health: "complex",
    },
    {
      id: "mod-graph",
      name: "graph",
      path: "src/graph",
      role: "Constructs module & package dependency graphs, computes centrality, and flags circular imports.",
      files: 28,
      lines: 5410,
      symbols: 184,
      avgComplexity: 5.8,
      maxComplexity: 11,
      languages: ["TypeScript"],
      entrypoints: ["src/graph/dependency-builder.ts", "src/graph/cycle-detector.ts"],
      health: "clean",
    },
    {
      id: "mod-search",
      name: "search",
      path: "src/search",
      role: "Hybrid semantic retrieval combining dense embeddings, keyword boosting, and cross-encoder reranking.",
      files: 38,
      lines: 7120,
      symbols: 236,
      avgComplexity: 6.1,
      maxComplexity: 12,
      languages: ["TypeScript", "Python"],
      entrypoints: ["src/search/semantic-retriever.ts", "src/search/reranker.py"],
      health: "clean",
    },
    {
      id: "mod-storage",
      name: "storage",
      path: "src/storage",
      role: "Abstracts vector index persistence, metadata snapshots, and SQL migration scripts.",
      files: 32,
      lines: 5280,
      symbols: 174,
      avgComplexity: 4.5,
      maxComplexity: 8,
      languages: ["TypeScript", "SQL"],
      entrypoints: ["src/storage/vector-store.ts", "src/storage/migrations.sql"],
      health: "clean",
    },
    {
      id: "mod-shared",
      name: "shared",
      path: "src/shared",
      role: "Common configuration loaders, structured logging helpers, retry policies, and telemetry wrappers.",
      files: 28,
      lines: 4190,
      symbols: 130,
      avgComplexity: 3.9,
      maxComplexity: 7,
      languages: ["TypeScript", "YAML"],
      entrypoints: ["src/shared/logger.ts", "src/shared/config.ts"],
      health: "clean",
    },
  ],
  symbols: [
    {
      id: "sym-1",
      name: "IndexingPipeline",
      kind: "class",
      filePath: "src/indexer/pipeline.ts",
      module: "indexer",
      lineStart: 13,
      lineEnd: 118,
      complexity: 12,
      exported: true,
      signature: "class IndexingPipeline",
      description: "Coordinates file discovery, AST extraction, dependency graph generation, and vector upserts.",
      referencesCount: 19,
    },
    {
      id: "sym-2",
      name: "parseBatch",
      kind: "function",
      filePath: "src/parser/ast-extractor.ts",
      module: "parser",
      lineStart: 12,
      lineEnd: 84,
      complexity: 16,
      exported: true,
      signature: "parseBatch(filePaths: string[], concurrency?: number): Promise<ParsedFile[]>",
      description: "Runs bounded-concurrency tree-sitter AST extraction across a batch of source files.",
      referencesCount: 24,
    },
    {
      id: "sym-3",
      name: "DependencyBuilder",
      kind: "class",
      filePath: "src/graph/dependency-builder.ts",
      module: "graph",
      lineStart: 9,
      lineEnd: 142,
      complexity: 10,
      exported: true,
      signature: "class DependencyBuilder",
      description: "Transforms parsed import specs into normalized graph nodes, edges, and cycle lists.",
      referencesCount: 14,
    },
    {
      id: "sym-4",
      name: "detectCycles",
      kind: "function",
      filePath: "src/graph/cycle-detector.ts",
      module: "graph",
      lineStart: 1,
      lineEnd: 30,
      complexity: 8,
      exported: true,
      signature: "detectCycles(nodes: string[], edges: GraphEdge[]): string[][]",
      description: "DFS-based strongly connected path detector that surfaces circular import chains.",
      referencesCount: 7,
    },
    {
      id: "sym-5",
      name: "SemanticRetriever",
      kind: "service",
      filePath: "src/search/semantic-retriever.ts",
      module: "search",
      lineStart: 10,
      lineEnd: 96,
      complexity: 7,
      exported: true,
      signature: "class SemanticRetriever",
      description: "Executes hybrid vector + metadata-filtered searches and produces match explanations.",
      referencesCount: 16,
    },
    {
      id: "sym-6",
      name: "VectorStore",
      kind: "service",
      filePath: "src/storage/vector-store.ts",
      module: "storage",
      lineStart: 14,
      lineEnd: 164,
      complexity: 6,
      exported: true,
      signature: "class VectorStore",
      description: "Handles batched embedding upserts, cosine similarity lookups, and namespace cleanup.",
      referencesCount: 22,
    },
    {
      id: "sym-7",
      name: "IndexJobConfig",
      kind: "interface",
      filePath: "src/indexer/pipeline.ts",
      module: "indexer",
      lineStart: 6,
      lineEnd: 11,
      complexity: 2,
      exported: true,
      signature: "interface IndexJobConfig",
      description: "Input configuration contract passed to each indexing pipeline execution.",
      referencesCount: 11,
    },
    {
      id: "sym-8",
      name: "createSemanticChunks",
      kind: "function",
      filePath: "src/indexer/chunker.ts",
      module: "indexer",
      lineStart: 42,
      lineEnd: 138,
      complexity: 14,
      exported: true,
      signature: "createSemanticChunks(parsed: ParsedFile[], graph: DependencyGraph): Promise<Chunk[]>",
      description: "Splits AST symbols into context-preserving chunks enriched with neighbor dependency summaries.",
      referencesCount: 9,
    },
    {
      id: "sym-9",
      name: "rerank_candidates",
      kind: "function",
      filePath: "src/search/reranker.py",
      module: "search",
      lineStart: 28,
      lineEnd: 112,
      complexity: 9,
      exported: true,
      signature: "def rerank_candidates(query: str, hits: list[dict]) -> list[dict]",
      description: "Applies cross-encoder scoring to reorder dense retrieval candidates by semantic precision.",
      referencesCount: 5,
    },
    {
      id: "sym-10",
      name: "resolveLanguageParser",
      kind: "function",
      filePath: "src/parser/language-registry.ts",
      module: "parser",
      lineStart: 18,
      lineEnd: 74,
      complexity: 4,
      exported: true,
      signature: "resolveLanguageParser(filePath: string): LanguageGrammar | null",
      description: "Maps file extensions and shebangs to their registered AST grammar module.",
      referencesCount: 15,
    },
  ],
};

export const MOCK_DEPENDENCY_GRAPH: DependencyGraph = {
  repoId: "repomate-core",
  generatedAt: "2026-12-28T03:44:21.000Z",
  totalNodes: 11,
  totalEdges: 15,
  circularCycles: [
    ["pipeline", "chunker", "dependency-builder", "pipeline"],
    ["semantic-retriever", "reranker", "semantic-retriever"],
  ],
  externalPackages: 3,
  maxDepth: 4,
  nodes: [
    {
      id: "api-entry",
      label: "index-controller.ts",
      path: "src/api/index-controller.ts",
      layer: "ui",
      type: "internal",
      language: "TypeScript",
      lines: 186,
      inDegree: 0,
      outDegree: 2,
      x: 110,
      y: 230,
    },
    {
      id: "pipeline",
      label: "pipeline.ts",
      path: "src/indexer/pipeline.ts",
      layer: "feature",
      type: "internal",
      language: "TypeScript",
      lines: 342,
      inDegree: 2,
      outDegree: 4,
      isCircular: true,
      x: 310,
      y: 135,
    },
    {
      id: "semantic-retriever",
      label: "semantic-retriever.ts",
      path: "src/search/semantic-retriever.ts",
      layer: "feature",
      type: "internal",
      language: "TypeScript",
      lines: 288,
      inDegree: 2,
      outDegree: 2,
      isCircular: true,
      x: 310,
      y: 335,
    },
    {
      id: "chunker",
      label: "chunker.ts",
      path: "src/indexer/chunker.ts",
      layer: "service",
      type: "internal",
      language: "TypeScript",
      lines: 218,
      inDegree: 1,
      outDegree: 1,
      isCircular: true,
      x: 530,
      y: 75,
    },
    {
      id: "ast-extractor",
      label: "ast-extractor.ts",
      path: "src/parser/ast-extractor.ts",
      layer: "service",
      type: "internal",
      language: "TypeScript",
      lines: 428,
      inDegree: 1,
      outDegree: 2,
      x: 530,
      y: 195,
    },
    {
      id: "dependency-builder",
      label: "dependency-builder.ts",
      path: "src/graph/dependency-builder.ts",
      layer: "service",
      type: "internal",
      language: "TypeScript",
      lines: 364,
      inDegree: 2,
      outDegree: 2,
      isCircular: true,
      x: 745,
      y: 120,
    },
    {
      id: "reranker",
      label: "reranker.py",
      path: "src/search/reranker.py",
      layer: "service",
      type: "internal",
      language: "Python",
      lines: 204,
      inDegree: 1,
      outDegree: 1,
      isCircular: true,
      x: 530,
      y: 390,
    },
    {
      id: "vector-store",
      label: "vector-store.ts",
      path: "src/storage/vector-store.ts",
      layer: "infra",
      type: "internal",
      language: "TypeScript",
      lines: 248,
      inDegree: 2,
      outDegree: 1,
      x: 745,
      y: 300,
    },
    {
      id: "cycle-detector",
      label: "cycle-detector.ts",
      path: "src/graph/cycle-detector.ts",
      layer: "domain",
      type: "internal",
      language: "TypeScript",
      lines: 174,
      inDegree: 1,
      outDegree: 0,
      x: 940,
      y: 120,
    },
    {
      id: "tree-sitter",
      label: "tree-sitter",
      path: "node_modules/tree-sitter",
      layer: "external",
      type: "external",
      inDegree: 1,
      outDegree: 0,
      x: 745,
      y: 210,
    },
    {
      id: "pgvector",
      label: "pgvector",
      path: "postgres/extension/pgvector",
      layer: "external",
      type: "external",
      inDegree: 1,
      outDegree: 0,
      x: 940,
      y: 300,
    },
  ],
  edges: [
    { id: "e1", source: "api-entry", target: "pipeline", kind: "import", weight: 3 },
    { id: "e2", source: "api-entry", target: "semantic-retriever", kind: "import", weight: 2 },
    { id: "e3", source: "pipeline", target: "chunker", kind: "import", weight: 3, isCircular: true },
    { id: "e4", source: "pipeline", target: "ast-extractor", kind: "import", weight: 4 },
    { id: "e5", source: "pipeline", target: "dependency-builder", kind: "import", weight: 3 },
    { id: "e6", source: "pipeline", target: "vector-store", kind: "import", weight: 2 },
    { id: "e7", source: "chunker", target: "dependency-builder", kind: "type-import", weight: 2, isCircular: true },
    { id: "e8", source: "dependency-builder", target: "pipeline", kind: "type-import", weight: 1, isCircular: true },
    { id: "e9", source: "dependency-builder", target: "cycle-detector", kind: "import", weight: 3 },
    { id: "e10", source: "ast-extractor", target: "tree-sitter", kind: "runtime", weight: 4 },
    { id: "e11", source: "semantic-retriever", target: "vector-store", kind: "import", weight: 4 },
    { id: "e12", source: "semantic-retriever", target: "reranker", kind: "dynamic", weight: 2, isCircular: true },
    { id: "e13", source: "reranker", target: "semantic-retriever", kind: "type-import", weight: 1, isCircular: true },
    { id: "e14", source: "vector-store", target: "pgvector", kind: "runtime", weight: 4 },
  ],
};

export const MOCK_SUGGESTED_QUERIES: string[] = [
  "How does the indexing pipeline parse files and store embeddings?",
  "Where are circular dependencies detected in the import graph?",
  "How are semantic search results filtered and reranked?",
  "Bounded concurrency batching for AST extraction",
  "Database vector similarity lookup and upsert logic",
];

export const MOCK_SEARCH_CORPUS: SemanticSearchResult[] = [
  {
    id: "sr-1",
    repoId: "repomate-core",
    filePath: "src/indexer/pipeline.ts",
    symbolName: "IndexingPipeline.runFullIndex",
    symbolKind: "class",
    language: "TypeScript",
    directory: "src/indexer",
    score: 0.96,
    lineStart: 21,
    lineEnd: 35,
    summary: "Executes full end-to-end indexing: file scan, AST parse, dependency graph, chunking, and vector upsert.",
    reason: "Direct semantic match for indexing orchestration, AST parsing, and embedding storage.",
    matchedTerms: ["index", "parse", "embeddings", "pipeline", "vector"],
    snippet: `async runFullIndex(config: IndexJobConfig) {
  const files = await this.scanWorkspaceFiles(config.repoId, config.branch);
  const parsed = await this.extractor.parseBatch(files, config.concurrency);

  const graph = this.graphBuilder.build(parsed);
  const chunks = await this.chunker.createSemanticChunks(parsed, graph);

  await this.vectorStore.upsertBatch(config.repoId, chunks);
  return { chunks: chunks.length };
}`,
  },
  {
    id: "sr-2",
    repoId: "repomate-core",
    filePath: "src/graph/cycle-detector.ts",
    symbolName: "detectCycles",
    symbolKind: "function",
    language: "TypeScript",
    directory: "src/graph",
    score: 0.94,
    lineStart: 1,
    lineEnd: 30,
    summary: "Traverses directed module adjacency list with DFS recursion stack to detect circular import chains.",
    reason: "Matches queries about circular dependencies, import loops, and graph cycle analysis.",
    matchedTerms: ["circular", "cycle", "dependency", "graph", "import"],
    snippet: `function dfs(node: string, path: string[]) {
  visited.add(node);
  stack.add(node);
  for (const next of adjacency.get(node) ?? []) {
    if (stack.has(next)) {
      const start = path.indexOf(next);
      cycles.push([...path.slice(start), next]);
    } else if (!visited.has(next)) {
      dfs(next, [...path, next]);
    }
  }
  stack.delete(node);
}`,
  },
  {
    id: "sr-3",
    repoId: "repomate-core",
    filePath: "src/parser/ast-extractor.ts",
    symbolName: "AstExtractor.parseBatch",
    symbolKind: "function",
    language: "TypeScript",
    directory: "src/parser",
    score: 0.91,
    lineStart: 12,
    lineEnd: 20,
    summary: "Processes source files in fixed-size concurrent windows using tree-sitter grammars.",
    reason: "Matches bounded concurrency, batching, and AST symbol extraction patterns.",
    matchedTerms: ["concurrency", "batch", "ast", "parse", "extract"],
    snippet: `async parseBatch(filePaths: string[], concurrency = 8) {
  const results = [];
  for (let i = 0; i < filePaths.length; i += concurrency) {
    const slice = filePaths.slice(i, i + concurrency);
    const parsed = await Promise.all(slice.map((path) => this.parseSingle(path)));
    results.push(...parsed);
  }
  return results;
}`,
  },
  {
    id: "sr-4",
    repoId: "repomate-core",
    filePath: "src/search/semantic-retriever.ts",
    symbolName: "SemanticRetriever.search",
    symbolKind: "service",
    language: "TypeScript",
    directory: "src/search",
    score: 0.89,
    lineStart: 13,
    lineEnd: 26,
    summary: "Runs dense vector similarity search, filters below minimum threshold, and annotates match rationale.",
    reason: "High alignment with semantic retrieval, score thresholding, and search result filtering.",
    matchedTerms: ["semantic", "search", "filter", "score", "similarity"],
    snippet: `async search(input: RetrievalQuery) {
  const topK = input.topK ?? 12;
  const minScore = input.minScore ?? 0.62;
  const denseHits = await this.vectorStore.similaritySearch(input.repoId, input.query, topK * 2);

  return denseHits
    .filter((hit) => hit.score >= minScore)
    .slice(0, topK);
}`,
  },
  {
    id: "sr-5",
    repoId: "repomate-core",
    filePath: "src/search/reranker.py",
    symbolName: "rerank_candidates",
    symbolKind: "function",
    language: "Python",
    directory: "src/search",
    score: 0.85,
    lineStart: 28,
    lineEnd: 46,
    summary: "Scores candidate code chunks against natural-language queries with a cross-encoder model.",
    reason: "Relevant to search reranking, scoring precision, and Python retrieval workers.",
    matchedTerms: ["rerank", "search", "score", "candidates", "python"],
    snippet: `def rerank_candidates(query: str, hits: list[dict]) -> list[dict]:
    pairs = [(query, hit["summary"] + "\\n" + hit["snippet"]) for hit in hits]
    scores = cross_encoder.predict(pairs)
    for hit, score in zip(hits, scores):
        hit["rerank_score"] = float(score)
    return sorted(hits, key=lambda h: h["rerank_score"], reverse=True)`,
  },
  {
    id: "sr-6",
    repoId: "repomate-core",
    filePath: "src/storage/vector-store.ts",
    symbolName: "VectorStore.upsertBatch",
    symbolKind: "service",
    language: "TypeScript",
    directory: "src/storage",
    score: 0.82,
    lineStart: 42,
    lineEnd: 68,
    summary: "Batches chunk vectors into transactional pgvector upserts scoped by repository ID.",
    reason: "Relevant to vector database persistence, embeddings storage, and pgvector queries.",
    matchedTerms: ["vector", "upsert", "storage", "embeddings", "database"],
    snippet: `async upsertBatch(repoId: string, chunks: SemanticChunk[]): Promise<void> {
  const tx = await this.pool.connect();
  try {
    await tx.query("BEGIN");
    for (const chunk of chunks) {
      await tx.query(UPSERT_SQL, [repoId, chunk.id, chunk.vector, chunk.metadata]);
    }
    await tx.query("COMMIT");
  } finally {
    tx.release();
  }
}`,
  },
];
