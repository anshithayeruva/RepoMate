import path from "path";
import {
  EXTENSION_LANGUAGE_MAP,
  IGNORED_DIRECTORIES,
  IGNORED_FILE_PATTERNS,
  MAX_INDEXABLE_FILE_BYTES,
} from "@repomate/shared";

export function isIgnoredPath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);

  for (let i = 0; i < segments.length - 1; i += 1) {
    if (IGNORED_DIRECTORIES.has(segments[i])) {
      return true;
    }
  }

  const fileName = segments[segments.length - 1] ?? "";
  if (fileName.startsWith(".") && fileName !== ".env.example") {
    return true;
  }

  return IGNORED_FILE_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function detectLanguage(filePath: string): string {
  const ext = path.extname(filePath).replace(/^\./, "").toLowerCase();
  return EXTENSION_LANGUAGE_MAP[ext] ?? "Text";
}

export function isSupportedSourceFile(filePath: string, sizeBytes?: number): boolean {
  if (isIgnoredPath(filePath)) {
    return false;
  }
  if (sizeBytes !== undefined && sizeBytes > MAX_INDEXABLE_FILE_BYTES) {
    return false;
  }
  const ext = path.extname(filePath).replace(/^\./, "").toLowerCase();
  return Boolean(EXTENSION_LANGUAGE_MAP[ext]);
}

export function getTopDirectory(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "root";
  }
  if (parts[0] === "src" && parts.length > 2) {
    return `src/${parts[1]}`;
  }
  if ((parts[0] === "apps" || parts[0] === "packages") && parts.length > 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  return parts[0];
}
