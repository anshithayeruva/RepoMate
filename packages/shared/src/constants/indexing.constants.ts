import type { IndexingStage, IndexingStageKey } from "../types";

export const IGNORED_DIRECTORIES = new Set<string>([
  "node_modules",
  ".git",
  ".next",
  ".nuxt",
  ".turbo",
  ".cache",
  ".venv",
  "venv",
  "__pycache__",
  "dist",
  "build",
  "out",
  "coverage",
  "vendor",
  "target",
  ".idea",
  ".vscode",
]);

export const IGNORED_FILE_PATTERNS: RegExp[] = [
  /\.lock$/i,
  /package-lock\.json$/i,
  /pnpm-lock\.yaml$/i,
  /yarn\.lock$/i,
  /\.min\.(js|css)$/i,
  /\.map$/i,
  /\.(png|jpe?g|gif|webp|ico|svg|bmp|tiff|pdf|zip|tar|gz|woff2?|ttf|eot|mp3|mp4|wav|exe|dll|so|dylib|wasm)$/i,
];

export const EXTENSION_LANGUAGE_MAP: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TypeScript",
  mts: "TypeScript",
  cts: "TypeScript",
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  py: "Python",
  go: "Go",
  rs: "Rust",
  java: "Java",
  sql: "SQL",
  prisma: "Prisma",
  json: "JSON",
  yml: "YAML",
  yaml: "YAML",
  css: "CSS",
  scss: "CSS",
  md: "Markdown",
  mdx: "Markdown",
  sh: "Shell",
};

export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#DCE7E8",
  JavaScript: "#E5DFC5",
  Python: "#A9B9AE",
  Go: "#8FB9BE",
  Rust: "#C9A99B",
  Java: "#B8A9C9",
  SQL: "#9FB4C7",
  Prisma: "#A3C1AD",
  YAML: "#7D9094",
  JSON: "#A9B9AE",
  CSS: "#B9C9CB",
  Markdown: "#8FA1A3",
  Shell: "#8D9E9F",
};

export const MAX_INDEXABLE_FILE_BYTES = 512 * 1024; // 512 KB per file

export const DEFAULT_INDEXING_STAGES: Array<{
  key: IndexingStageKey;
  label: string;
  description: string;
}> = [
  {
    key: "cloning",
    label: "Fetch Snapshot",
    description: "Sync repository tree and commit metadata from provider",
  },
  {
    key: "scanning",
    label: "File Discovery",
    description: "Filter ignored directories, binaries, and oversized files",
  },
  {
    key: "parsing_ast",
    label: "AST Structure Parse",
    description: "Extract classes, functions, methods, interfaces, and imports with Tree-sitter",
  },
  {
    key: "building_graph",
    label: "Dependency Graph",
    description: "Resolve internal and external import relationships and detect cycles",
  },
  {
    key: "embedding",
    label: "Vector Embeddings",
    description: "Chunk source code and store pgvector embeddings for semantic search",
  },
];

export function createInitialIndexingStages(): IndexingStage[] {
  return DEFAULT_INDEXING_STAGES.map((stage) => ({
    ...stage,
    status: "pending",
  }));
}
