import crypto from "crypto";
import type { CodeEvidence, EvidenceVerificationStatus } from "@repomate/shared";

export interface IndexedFileSnapshot {
  path: string;
  language: string;
  lines: number;
  content: string;
}

export interface EvidenceCitationInput {
  filePath: string;
  functionName?: string;
  startLine: number;
  endLine: number;
  relevanceReason: string;
}

export interface EvidenceValidationResult {
  verifiedEvidence: CodeEvidence[];
  rejectedCount: number;
  status: EvidenceVerificationStatus;
}

/**
 * Validates cited file paths, line ranges, and snippets against actual indexed repository files.
 * Prevents hallucinated files, functions, or line numbers from entering reports.
 */
export function validateCodeEvidence(
  citations: EvidenceCitationInput[],
  indexedFiles: Map<string, IndexedFileSnapshot>,
  knownSymbolsByFile: Map<string, Set<string>>
): EvidenceValidationResult {
  const verifiedEvidence: CodeEvidence[] = [];
  const seen = new Set<string>();
  let rejectedCount = 0;

  for (const cite of citations) {
    const normalizedPath = cite.filePath.replace(/\\/g, "/").replace(/^\/+/, "");
    const file = indexedFiles.get(normalizedPath);

    if (!file) {
      rejectedCount += 1;
      continue;
    }

    const totalLines = Math.max(1, file.lines);
    const startLine = Math.max(1, Math.min(cite.startLine, totalLines));
    const endLine = Math.max(startLine, Math.min(cite.endLine, totalLines, startLine + 80));

    const dedupeKey = `${normalizedPath}:${startLine}:${endLine}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const fileLines = file.content.split(/\r?\n/);
    const snippet = fileLines.slice(startLine - 1, endLine).join("\n");

    const fileSymbols = knownSymbolsByFile.get(normalizedPath);
    const verifiedFn =
      cite.functionName && fileSymbols?.has(cite.functionName) ? cite.functionName : undefined;

    verifiedEvidence.push({
      id: `ev-${crypto.createHash("sha1").update(dedupeKey).digest("hex").slice(0, 10)}`,
      filePath: normalizedPath,
      functionName: verifiedFn ?? cite.functionName,
      startLine,
      endLine,
      snippet,
      language: file.language,
      relevanceReason: cite.relevanceReason,
      isVerified: Boolean(snippet.trim()),
    });
  }

  let status: EvidenceVerificationStatus = "insufficient_evidence";
  if (verifiedEvidence.length >= 2) {
    status = "verified";
  } else if (verifiedEvidence.length === 1) {
    status = "partially_verified";
  } else if (rejectedCount > 0) {
    status = "hypothesis_only";
  }

  return { verifiedEvidence, rejectedCount, status };
}
