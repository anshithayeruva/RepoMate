import crypto from "crypto";
import type { TestResult } from "@repomate/shared";

export interface ParsedTestRun {
  results: TestResult[];
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
}

/**
 * Parses stdout/stderr from Node test runner, Vitest, Jest, or Mocha into structured TestResult[].
 */
export function parseTestRunnerOutput(
  framework: string,
  stdout: string,
  stderr: string,
  exitCode: number | null
): ParsedTestRun {
  const combined = `${stdout}\n${stderr}`;
  const results: TestResult[] = [];
  const seen = new Set<string>();

  const addResult = (
    name: string,
    status: TestResult["status"],
    durationMs = 0,
    errorMessage?: string
  ): void => {
    const cleanName = name.trim();
    if (!cleanName || seen.has(cleanName)) return;
    seen.add(cleanName);
    results.push({
      id: `tr-${crypto.createHash("sha1").update(cleanName).digest("hex").slice(0, 8)}`,
      name: cleanName,
      status,
      durationMs,
      ...(errorMessage ? { errorMessage } : {}),
    });
  };

  // Match Node --test / Vitest / Jest check/cross lines: ✔ name (12ms) or ✖ name (12ms) or ✓ / ×
  const lineRegex = /^\s*(✔|✓|PASS|ok\s+\d+\s+-|✖|×|✕|FAIL|not ok\s+\d+\s+-)\s+(.+?)(?:\s+\((\d+(?:\.\d+)?)\s*m?s\))?$/gm;
  let match: RegExpExecArray | null;
  while ((match = lineRegex.exec(combined)) !== null) {
    const marker = match[1];
    const name = match[2].replace(/\s+#\s*(SKIP|TODO).*$/i, "").trim();
    const durationMs = match[3] ? Math.round(parseFloat(match[3])) : 1;

    if (/skip|todo/i.test(match[0])) {
      addResult(name, "skipped", durationMs);
    } else if (/^(✔|✓|PASS|ok)/.test(marker)) {
      addResult(name, "passed", durationMs);
    } else {
      addResult(name, "failed", durationMs, extractFailureContext(combined, name));
    }
  }

  // Fallback: if runner exited cleanly or with error without per-test lines
  if (results.length === 0) {
    if (exitCode === 0) {
      addResult(`${framework} test suite`, "passed", 1);
    } else {
      addResult(
        `${framework} test suite`,
        "failed",
        1,
        stderr.trim().slice(0, 1000) || stdout.trim().slice(0, 1000) || `Exited with code ${exitCode}`
      );
    }
  }

  const passedTests = results.filter((r) => r.status === "passed").length;
  const failedTests = results.filter((r) => r.status === "failed").length;
  const skippedTests = results.filter((r) => r.status === "skipped").length;

  return {
    results,
    totalTests: results.length,
    passedTests,
    failedTests,
    skippedTests,
  };
}

function extractFailureContext(output: string, testName: string): string | undefined {
  const idx = output.indexOf(testName);
  if (idx === -1) return undefined;
  return output.slice(idx, idx + 400).trim();
}
