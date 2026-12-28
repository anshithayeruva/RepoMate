import type { DiffLine } from "@repomate/shared";

export interface ComputedDiff {
  additions: number;
  deletions: number;
  lines: DiffLine[];
  unifiedDiff: string;
}

/**
 * Computes a line-by-line LCS diff between original and proposed code,
 * returning both structured DiffLine[] for UI editors and a unified diff string.
 */
export function computeCodeDiff(
  filePath: string,
  previousCode: string,
  proposedCode: string
): ComputedDiff {
  const oldLines = previousCode === "" ? [] : previousCode.split(/\r?\n/);
  const newLines = proposedCode === "" ? [] : proposedCode.split(/\r?\n/);

  const m = oldLines.length;
  const n = newLines.length;

  // For very large files, fall back to a fast prefix/suffix diff to keep O(N) memory
  if (m * n > 250000) {
    return computeFastLinearDiff(filePath, oldLines, newLines);
  }

  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let oldNum = 1;
  let newNum = 1;
  let additions = 0;
  let deletions = 0;

  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      lines.push({
        type: "context",
        oldLineNumber: oldNum,
        newLineNumber: newNum,
        content: oldLines[i],
      });
      i += 1;
      j += 1;
      oldNum += 1;
      newNum += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({
        type: "removed",
        oldLineNumber: oldNum,
        content: oldLines[i],
      });
      deletions += 1;
      i += 1;
      oldNum += 1;
    } else {
      lines.push({
        type: "added",
        newLineNumber: newNum,
        content: newLines[j],
      });
      additions += 1;
      j += 1;
      newNum += 1;
    }
  }

  while (i < m) {
    lines.push({ type: "removed", oldLineNumber: oldNum, content: oldLines[i] });
    deletions += 1;
    i += 1;
    oldNum += 1;
  }

  while (j < n) {
    lines.push({ type: "added", newLineNumber: newNum, content: newLines[j] });
    additions += 1;
    j += 1;
    newNum += 1;
  }

  const unifiedBody = lines
    .map((l) => {
      if (l.type === "added") return `+${l.content}`;
      if (l.type === "removed") return `-${l.content}`;
      return ` ${l.content}`;
    })
    .join("\n");

  const unifiedDiff = [
    `--- a/${filePath}`,
    `+++ b/${filePath}`,
    `@@ -1,${oldLines.length} +1,${newLines.length} @@`,
    unifiedBody,
  ].join("\n");

  return { additions, deletions, lines, unifiedDiff };
}

function computeFastLinearDiff(
  filePath: string,
  oldLines: string[],
  newLines: string[]
): ComputedDiff {
  let prefix = 0;
  while (
    prefix < oldLines.length &&
    prefix < newLines.length &&
    oldLines[prefix] === newLines[prefix]
  ) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < oldLines.length - prefix &&
    suffix < newLines.length - prefix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const lines: DiffLine[] = [];
  for (let i = 0; i < prefix; i += 1) {
    lines.push({ type: "context", oldLineNumber: i + 1, newLineNumber: i + 1, content: oldLines[i] });
  }

  const removedSlice = oldLines.slice(prefix, oldLines.length - suffix);
  const addedSlice = newLines.slice(prefix, newLines.length - suffix);

  removedSlice.forEach((content, idx) => {
    lines.push({ type: "removed", oldLineNumber: prefix + idx + 1, content });
  });
  addedSlice.forEach((content, idx) => {
    lines.push({ type: "added", newLineNumber: prefix + idx + 1, content });
  });

  for (let s = 0; s < suffix; s += 1) {
    const oldIdx = oldLines.length - suffix + s;
    const newIdx = newLines.length - suffix + s;
    lines.push({
      type: "context",
      oldLineNumber: oldIdx + 1,
      newLineNumber: newIdx + 1,
      content: oldLines[oldIdx],
    });
  }

  const unifiedDiff = [
    `--- a/${filePath}`,
    `+++ b/${filePath}`,
    `@@ -1,${oldLines.length} +1,${newLines.length} @@`,
    ...lines.map((l) => (l.type === "added" ? `+${l.content}` : l.type === "removed" ? `-${l.content}` : ` ${l.content}`)),
  ].join("\n");

  return {
    additions: addedSlice.length,
    deletions: removedSlice.length,
    lines,
    unifiedDiff,
  };
}
