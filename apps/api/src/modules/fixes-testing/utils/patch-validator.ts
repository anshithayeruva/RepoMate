import path from "path";

export interface PatchValidationResult {
  valid: boolean;
  normalizedPath: string;
  errors: string[];
}

const FORBIDDEN_PATH_PREFIXES = [".git/", ".env", "node_modules/", ".ssh/"];

/**
 * Validates a proposed file path against path-traversal and restricted-file rules.
 */
export function validateSafeRepoPath(filePath: string): PatchValidationResult {
  const errors: string[] = [];
  const trimmed = filePath.trim();

  if (!trimmed) {
    return { valid: false, normalizedPath: "", errors: ["File path cannot be empty"] };
  }

  if (trimmed.includes("\0")) {
    errors.push("File path contains null bytes");
  }

  if (path.isAbsolute(trimmed) || /^[a-zA-Z]:/.test(trimmed)) {
    errors.push(`Absolute file paths are forbidden: "${trimmed}"`);
  }

  const normalized = path.posix.normalize(trimmed.replace(/\\/g, "/")).replace(/^\/+/, "");

  if (normalized === ".." || normalized.startsWith("../") || normalized.includes("/../")) {
    errors.push(`Path traversal detected in "${trimmed}"`);
  }

  for (const prefix of FORBIDDEN_PATH_PREFIXES) {
    if (normalized === prefix.replace(/\/$/, "") || normalized.startsWith(prefix)) {
      errors.push(`Modifying restricted path "${normalized}" is forbidden`);
    }
  }

  return {
    valid: errors.length === 0,
    normalizedPath: normalized,
    errors,
  };
}

/**
 * Validates a proposed code patch for structural integrity and safety.
 */
export function validateProposedPatch(params: {
  filePath: string;
  changeType: "modified" | "added" | "deleted";
  previousCode: string;
  proposedCode: string;
  existingRepoPaths: Set<string>;
}): PatchValidationResult {
  const pathCheck = validateSafeRepoPath(params.filePath);
  const errors = [...pathCheck.errors];

  if (params.changeType === "modified" && !params.existingRepoPaths.has(pathCheck.normalizedPath)) {
    errors.push(`Target file "${pathCheck.normalizedPath}" does not exist in indexed repository`);
  }

  if (params.changeType !== "deleted" && !params.proposedCode.trim()) {
    errors.push(`Proposed code for "${pathCheck.normalizedPath}" cannot be empty`);
  }

  if (params.proposedCode.includes("\0")) {
    errors.push(`Proposed code for "${pathCheck.normalizedPath}" contains null bytes`);
  }

  if (params.proposedCode.length > 512 * 1024) {
    errors.push(`Proposed code for "${pathCheck.normalizedPath}" exceeds 512KB limit`);
  }

  // Reject newly introduced dangerous shell/eval patterns if not present in original
  const dangerousPatterns = [/\bchild_process\b/, /\beval\s*\(/, /\bnew\s+Function\s*\(/];
  for (const pattern of dangerousPatterns) {
    if (pattern.test(params.proposedCode) && !pattern.test(params.previousCode)) {
      errors.push(`Unsafe construct (${pattern.source}) introduced in "${pathCheck.normalizedPath}"`);
    }
  }

  return {
    valid: errors.length === 0,
    normalizedPath: pathCheck.normalizedPath,
    errors,
  };
}

/**
 * Validates generated test code before persisting as a proposal.
 */
export function validateGeneratedTestCode(filePath: string, code: string): PatchValidationResult {
  const pathCheck = validateSafeRepoPath(filePath);
  const errors = [...pathCheck.errors];

  if (!code.trim()) {
    errors.push("Generated test code cannot be empty");
  }

  if (!/\b(test|it|describe)\s*\(/.test(code)) {
    errors.push("Generated test code must contain at least one test/it/describe block");
  }

  if (/\bchild_process\b/.test(code) || /\brm\s+-rf\b/.test(code)) {
    errors.push("Generated test code contains forbidden shell execution patterns");
  }

  return {
    valid: errors.length === 0,
    normalizedPath: pathCheck.normalizedPath,
    errors,
  };
}
