import type { RepositoryStatus } from "@/types";

export function formatRelativeTime(isoDate: string | null): string {
  if (!isoDate) return "Never";
  const now = Date.now();
  const then = new Date(isoDate).getTime();
  const diffSec = Math.max(0, Math.floor((now - then) / 1000));

  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return value.toLocaleString("en-US");
}

export function formatBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(ms: number | undefined): string {
  if (ms === undefined) return "—";
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const min = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${min}m ${rem}s`;
}

export function getStatusLabel(status: RepositoryStatus): string {
  switch (status) {
    case "indexed":
      return "Indexed";
    case "indexing":
      return "Indexing";
    case "queued":
      return "Queued";
    case "error":
      return "Failed";
    case "not_indexed":
    default:
      return "Not Indexed";
  }
}

export function getComplexityLevel(score: number): "low" | "medium" | "high" {
  if (score <= 5) return "low";
  if (score <= 10) return "medium";
  return "high";
}

export function getLanguageColor(language?: string): string {
  const map: Record<string, string> = {
    TypeScript: "#6F91C2",
    JavaScript: "#A8BEDC",
    Python: "#7F9FC4",
    SQL: "#4F6F9C",
    CSS: "#95B0D6",
    Go: "#5F80B0",
    Rust: "#C4A77C",
    Markdown: "#8191AA",
    JSON: "#5C7BA6",
    YAML: "#A8B6CA",
  };
  if (!language) return "#8191AA";
  return map[language] ?? "#8191AA";
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
