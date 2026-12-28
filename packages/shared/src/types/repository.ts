/**
 * Shared TypeScript contracts for Module 1 – Repositories.
 * Consumed by both apps/api and apps/web.
 */

export type RepositoryStatus = "indexed" | "indexing" | "queued" | "error" | "not_indexed";

export type IndexingStageKey =
  | "cloning"
  | "scanning"
  | "parsing_ast"
  | "building_graph"
  | "embedding"
  | "completed"
  | "failed";

export interface LanguageStat {
  language: string;
  percentage: number;
  files: number;
  lines: number;
  color: string;
}

export interface Repository {
  id: string;
  name: string;
  fullName: string;
  description: string;
  defaultBranch: string;
  provider: "github" | "gitlab" | "local";
  url: string;
  visibility: "private" | "public";
  status: RepositoryStatus;
  primaryLanguage: string;
  languages: LanguageStat[];
  totalFiles: number;
  totalLines: number;
  totalSymbols: number;
  totalChunks: number;
  dependencyCount: number;
  circularDepsCount: number;
  stars?: number;
  lastCommitSha: string;
  lastCommitMessage: string;
  lastIndexedAt: string | null;
  updatedAt: string;
}

export interface ConnectRepositoryInput {
  url: string;
  branch?: string;
  provider: "github" | "gitlab" | "local";
  visibility?: "private" | "public";
  accessToken?: string;
}

export interface FileTreeNode {
  id: string;
  name: string;
  path: string;
  type: "file" | "directory";
  language?: string;
  sizeBytes?: number;
  lines?: number;
  symbolCount?: number;
  indexed?: boolean;
  children?: FileTreeNode[];
}

export interface FileContentResult {
  path: string;
  language: string;
  lines: number;
  sizeBytes: number;
  lastModified: string;
  content: string;
  symbols: string[];
}

export interface IndexingStage {
  key: IndexingStageKey;
  label: string;
  description: string;
  status: "pending" | "active" | "completed" | "failed";
  durationMs?: number;
  itemsProcessed?: number;
  totalItems?: number;
}

export interface IndexingLogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  stage: IndexingStageKey;
  message: string;
}

export interface IndexingStatus {
  repoId: string;
  jobId: string;
  state: RepositoryStatus;
  progress: number;
  currentStage: IndexingStageKey;
  startedAt: string;
  finishedAt: string | null;
  filesProcessed: number;
  totalFiles: number;
  symbolsExtracted: number;
  chunksGenerated: number;
  embeddingsStored: number;
  errorsCount: number;
  warningsCount: number;
  stages: IndexingStage[];
  logs: IndexingLogEntry[];
}

export interface IndexingRunSummary {
  jobId: string;
  commitSha: string;
  branch: string;
  trigger: "manual" | "webhook" | "scheduled";
  state: "indexed" | "error";
  startedAt: string;
  durationSec: number;
  filesChanged: number;
  chunksGenerated: number;
}

export type SymbolKind =
  | "class"
  | "function"
  | "interface"
  | "type"
  | "hook"
  | "component"
  | "service"
  | "constant";

export interface CodeSymbol {
  id: string;
  name: string;
  kind: SymbolKind;
  filePath: string;
  module: string;
  lineStart: number;
  lineEnd: number;
  complexity: number;
  exported: boolean;
  signature: string;
  description: string;
  referencesCount: number;
}

export interface StructureModule {
  id: string;
  name: string;
  path: string;
  role: string;
  files: number;
  lines: number;
  symbols: number;
  avgComplexity: number;
  maxComplexity: number;
  languages: string[];
  entrypoints: string[];
  health: "clean" | "attention" | "complex";
}

export interface StructureAnalysis {
  repoId: string;
  analyzedAt: string;
  totalModules: number;
  totalFiles: number;
  totalLines: number;
  totalSymbols: number;
  averageComplexity: number;
  highComplexityCount: number;
  languages: LanguageStat[];
  symbolBreakdown: { kind: SymbolKind; count: number }[];
  modules: StructureModule[];
  symbols: CodeSymbol[];
}

export type DependencyNodeLayer =
  | "ui"
  | "feature"
  | "service"
  | "domain"
  | "infra"
  | "external";

export interface DependencyNode {
  id: string;
  label: string;
  path: string;
  layer: DependencyNodeLayer;
  type: "internal" | "external";
  language?: string;
  lines?: number;
  inDegree: number;
  outDegree: number;
  isCircular?: boolean;
  x: number;
  y: number;
}

export interface DependencyEdge {
  id: string;
  source: string;
  target: string;
  kind: "import" | "type-import" | "dynamic" | "runtime";
  weight: number;
  isCircular?: boolean;
}

export interface DependencyGraph {
  repoId: string;
  generatedAt: string;
  totalNodes: number;
  totalEdges: number;
  circularCycles: string[][];
  externalPackages: number;
  maxDepth: number;
  nodes: DependencyNode[];
  edges: DependencyEdge[];
}

export interface DependencyLookupResult {
  repoId: string;
  filePath: string;
  dependencies: DependencyNode[];
  dependents: DependencyNode[];
}

export interface SemanticSearchFilters {
  languages?: string[];
  directories?: string[];
  symbolKinds?: SymbolKind[];
  minScore?: number;
  limit?: number;
}

export interface SemanticSearchResult {
  id: string;
  repoId: string;
  filePath: string;
  symbolName: string;
  symbolKind: SymbolKind;
  language: string;
  directory: string;
  score: number;
  lineStart: number;
  lineEnd: number;
  summary: string;
  reason: string;
  snippet: string;
  matchedTerms: string[];
}

export interface SemanticSearchResponse {
  query: string;
  repoId: string;
  latencyMs: number;
  totalMatches: number;
  results: SemanticSearchResult[];
}

export interface GitHubRepoMetadata {
  owner: string;
  name: string;
  fullName: string;
  description: string;
  defaultBranch: string;
  visibility: "private" | "public";
  url: string;
  primaryLanguage: string;
  stars: number;
  lastCommitSha: string;
  lastCommitMessage: string;
  updatedAt: string;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
