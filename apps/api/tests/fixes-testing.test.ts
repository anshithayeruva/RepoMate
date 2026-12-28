import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { aiGeneratedTestsOutputSchema, aiProposedFixOutputSchema } from "@repomate/shared";
import { DockerRunnerService } from "../src/modules/fixes-testing/test-execution/docker-runner.service";
import { SandboxService } from "../src/modules/fixes-testing/test-execution/sandbox.service";
import { computeCodeDiff } from "../src/modules/fixes-testing/utils/diff-generator";
import { sanitizeExecutionError } from "../src/modules/fixes-testing/utils/error-handler";
import {
  validateGeneratedTestCode,
  validateProposedPatch,
  validateSafeRepoPath,
} from "../src/modules/fixes-testing/utils/patch-validator";
import { parseTestRunnerOutput } from "../src/modules/fixes-testing/utils/test-result-parser";

test("computeCodeDiff calculates additions, deletions, and unified diff accurately", () => {
  const prev = ["const a = 1;", "const b = 2;", "return a + b;"].join("\n");
  const next = ["const a = 1;", "const b = 3;", "const c = 4;", "return a + b + c;"].join("\n");
  const diff = computeCodeDiff("src/math.ts", prev, next);

  assert.equal(diff.additions, 3);
  assert.equal(diff.deletions, 2);
  assert.match(diff.unifiedDiff, /--- a\/src\/math\.ts/);
  assert.match(diff.unifiedDiff, /\+\+\+ b\/src\/math\.ts/);
});

test("validateSafeRepoPath blocks path traversal and restricted files", () => {
  assert.equal(validateSafeRepoPath("../secrets.txt").valid, false);
  assert.equal(validateSafeRepoPath("/etc/passwd").valid, false);
  assert.equal(validateSafeRepoPath(".env").valid, false);
  assert.equal(validateSafeRepoPath("src/auth/session.ts").valid, true);
});

test("validateProposedPatch rejects unknown target files and unsafe injections", () => {
  const existing = new Set(["src/auth/session.ts"]);

  const missingTarget = validateProposedPatch({
    filePath: "src/nonexistent.ts",
    changeType: "modified",
    previousCode: "",
    proposedCode: "export const x = 1;",
    existingRepoPaths: existing,
  });
  assert.equal(missingTarget.valid, false);

  const unsafePatch = validateProposedPatch({
    filePath: "src/auth/session.ts",
    changeType: "modified",
    previousCode: "export const ok = true;",
    proposedCode: "import { exec } from 'child_process'; exec('rm -rf /');",
    existingRepoPaths: existing,
  });
  assert.equal(unsafePatch.valid, false);
});

test("validateGeneratedTestCode requires test/it/describe blocks and safe paths", () => {
  assert.equal(validateGeneratedTestCode("tests/a.test.ts", "const x = 1;").valid, false);
  assert.equal(
    validateGeneratedTestCode("tests/a.test.ts", "test('works', () => { expect(1).toBe(1); });").valid,
    true
  );
});

test("Zod schemas validate LLM fix and test outputs and reject malformed JSON", () => {
  assert.equal(
    aiProposedFixOutputSchema.safeParse({
      title: "Fix null check",
      summary: "Guard against undefined token",
      explanation: "Adds early return",
      confidenceLevel: 85,
      files: [
        {
          filePath: "src/auth.ts",
          changeType: "modified",
          summary: "Add guard",
          aiExplanation: "Prevents TypeError",
          proposedCode: "export function auth(t?: string) { return Boolean(t); }",
        },
      ],
    }).success,
    true
  );

  assert.equal(aiGeneratedTestsOutputSchema.safeParse({ tests: [] }).success, false);
});

test("SandboxService creates isolated temp workspace and cleans it up", async () => {
  const sandbox = new SandboxService();
  const dir = await sandbox.prepareWorkspace({
    executionId: "test-exec-1",
    repoFiles: [{ path: "src/index.js", content: "module.exports = () => 1;" }],
    fixChanges: [{ filePath: "src/index.js", changeType: "modified", proposedCode: "module.exports = () => 2;" }],
    testFiles: [{ filePath: "tests/index.test.js", code: "test('ok', () => {});" }],
  });

  const patched = await fs.readFile(path.join(dir, "src", "index.js"), "utf8");
  assert.equal(patched, "module.exports = () => 2;");

  await sandbox.cleanupWorkspace(dir);
  await assert.rejects(() => fs.stat(dir));
});

test("DockerRunnerService selects predefined runner commands without shell injection", () => {
  const runner = new DockerRunnerService();
  assert.deepEqual(runner.getRunnerCommand("vitest", ["tests/a.test.ts"]), [
    "npx",
    "--no-install",
    "vitest",
    "run",
    "tests/a.test.ts",
  ]);
  assert.deepEqual(runner.getRunnerCommand("node:test", ["tests/a.test.js", "$(evil)"]), [
    "node",
    "--test",
    "tests/a.test.js",
  ]);
});

test("parseTestRunnerOutput parses passed and failed test lines", () => {
  const parsed = parseTestRunnerOutput(
    "node:test",
    [
      "✔ handles valid session (4.2ms)",
      "✖ rejects expired token (1.5ms)",
    ].join("\n"),
    "",
    1
  );

  assert.equal(parsed.totalTests, 2);
  assert.equal(parsed.passedTests, 1);
  assert.equal(parsed.failedTests, 1);
});

test("sanitizeExecutionError redacts DB URLs and tokens", () => {
  const out = sanitizeExecutionError(
    new Error("postgresql://user:pass@host/db failed with ghp_secretToken123")
  );
  assert.doesNotMatch(out, /pass@host/);
  assert.doesNotMatch(out, /ghp_secretToken123/);
});
