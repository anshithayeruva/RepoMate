import type { DiffLine } from "@repomate/shared";
import { computeCodeDiff } from "../utils/diff-generator";

export class DiffService {
  public buildFileDiff(
    filePath: string,
    previousCode: string,
    proposedCode: string
  ): {
    additions: number;
    deletions: number;
    lines: DiffLine[];
    unifiedDiff: string;
  } {
    return computeCodeDiff(filePath, previousCode, proposedCode);
  }
}

export const diffService = new DiffService();
