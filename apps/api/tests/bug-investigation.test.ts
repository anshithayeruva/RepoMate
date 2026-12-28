import assert from "node:assert/strict";
import test from "node:test";
import { aiBugAnalysisOutputSchema, aiRootCauseOutputSchema } from "@repomate/shared";
import { ContextRetrievalService } from "../src/modules/bug-investigation/analysis/context-retrieval.service";
import { sanitizeInvestigationError } from "../src/modules/bug-investigation/utils/error-handler";
import { validateCodeEvidence } from "../src/modules/bug-investigation/utils/evidence-validator";
import { buildImpactAnalysisDto } from "../src/modules/bug-investigation/utils/investigation-mapper";
import { GitHubService } from "../src/modules/github/github.service";

test("GitHubService.listRepositoryIssues excludes pull requests", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify([
        {
          id: 1,
          number: 10,
          title: "Real bug issue",
          body: "Crash on login",
          state: "open",
          html_url: "https://github.com/org/repo/issues/10",
          user: { login: "alice" },
          labels: [{ name: "bug" }],
          assignees: [],
          comments: 1,
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-02T00:00:00.000Z",
        },
        {
          id: 2,
          number: 11,
          title: "PR that should be excluded",
          body: "",
          state: "open",
          html_url: "https://github.com/org/repo/pull/11",
          user: { login: "bob" },
          labels: [],
          assignees: [],
          comments: 0,
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-02T00:00:00.000Z",
          pull_request: { url: "https://api.github.com/repos/org/repo/pulls/11" },
        },
      ]),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )) as typeof fetch;

  try {
    const gh = new GitHubService();
    const issues = await gh.listRepositoryIssues("org", "repo");
    assert.equal(issues.length, 1);
    assert.equal(issues[0].number, 10);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("GitHubService.getIssue rejects pull requests with error", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        id: 2,
        number: 11,
        title: "PR",
        body: "",
        state: "open",
        html_url: "https://github.com/org/repo/pull/11",
        user: { login: "bob" },
        labels: [],
        assignees: [],
        comments: 0,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-02T00:00:00.000Z",
        pull_request: {},
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )) as typeof fetch;

  try {
    const gh = new GitHubService();
    await assert.rejects(() => gh.getIssue("org", "repo", 11), /pull request/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ContextRetrievalService.extractIssueSignals extracts files, symbols, and symptoms", () => {
  const service = new ContextRetrievalService();
  const signals = service.extractIssueSignals({
    title: "Session expires on refresh",
    description: "TypeError in src/auth/session.ts when calling refreshToken()",
    errorLogs: "TypeError: Cannot read properties of undefined\n  at refreshToken (src/auth/session.ts:42:10)",
    comments: [{ body: "Happens after page reload" }],
  });

  assert.ok(signals.mentionedFiles.includes("src/auth/session.ts"));
  assert.ok(signals.mentionedSymbols.includes("refreshToken"));
  assert.ok(signals.symptoms.length >= 1);
  assert.ok(signals.keywords.includes("session"));
});

test("validateCodeEvidence verifies real files/lines and rejects fabricated citations", () => {
  const indexedFiles = new Map([
    [
      "src/auth/session.ts",
      {
        path: "src/auth/session.ts",
        language: "TypeScript",
        lines: 5,
        content: [
          "export function refreshToken(token: string) {",
          "  if (!token) return null;",
          "  return token.trim();",
          "}",
          "// end",
        ].join("\n"),
      },
    ],
  ]);

  const symbols = new Map([["src/auth/session.ts", new Set(["refreshToken"])]]);

  const result = validateCodeEvidence(
    [
      {
        filePath: "src/auth/session.ts",
        functionName: "refreshToken",
        startLine: 1,
        endLine: 4,
        relevanceReason: "Token validation logic",
      },
      {
        filePath: "src/nonexistent/fake.ts",
        functionName: "fakeFn",
        startLine: 10,
        endLine: 20,
        relevanceReason: "Hallucinated file",
      },
    ],
    indexedFiles,
    symbols
  );

  assert.equal(result.verifiedEvidence.length, 1);
  assert.equal(result.rejectedCount, 1);
  assert.equal(result.status, "partially_verified");
  assert.equal(result.verifiedEvidence[0].isVerified, true);
  assert.match(result.verifiedEvidence[0].snippet, /refreshToken/);
});

test("Zod AI output schemas validate structured analysis and reject malformed payloads", () => {
  const validAnalysis = aiBugAnalysisOutputSchema.safeParse({
    problemSummary: "Null token crashes refresh handler",
    observedSymptoms: ["500 error on /refresh"],
    technicalObservations: ["Missing guard in refreshToken"],
    relevantFiles: ["src/auth/session.ts"],
    relevantFunctions: ["refreshToken"],
    aiHypotheses: [{ title: "Missing null check", description: "Token is undefined", likelihood: "high" }],
    confidenceLevel: 85,
    insufficientEvidence: false,
  });
  assert.equal(validAnalysis.success, true);

  const invalidRootCause = aiRootCauseOutputSchema.safeParse({
    summary: "",
    confidenceLevel: 150,
  });
  assert.equal(invalidRootCause.success, false);
});

test("buildImpactAnalysisDto aggregates direct and indirect counts accurately", () => {
  const dto = buildImpactAnalysisDto({
    issueId: "issue-1",
    repositoryId: "repo-1",
    modules: [
      {
        id: "m1",
        name: "src/auth",
        filePath: "src/auth/session.ts",
        description: "Auth",
        whyAffected: "Root cause",
        impactLevel: "high",
        dependencyType: "direct",
        relatedDependencies: [],
        relatedFunctions: ["refreshToken"],
        evidence: "Verified",
      },
      {
        id: "m2",
        name: "src/routes",
        filePath: "src/routes/auth.routes.ts",
        description: "Routes",
        whyAffected: "Imports session.ts",
        impactLevel: "medium",
        dependencyType: "indirect",
        relatedDependencies: ["src/auth/session.ts"],
        relatedFunctions: [],
        evidence: "Dependency edge",
      },
    ],
    graphNodes: [],
    graphEdges: [],
    generatedAt: new Date("2026-12-28T00:00:00.000Z"),
  });

  assert.equal(dto.totalAffectedFiles, 2);
  assert.equal(dto.totalAffectedModules, 2);
  assert.equal(dto.directDependenciesCount, 1);
  assert.equal(dto.indirectDependenciesCount, 1);
});

test("sanitizeInvestigationError redacts bearer tokens and API keys", () => {
  const sanitized = sanitizeInvestigationError(
    new Error("Failed with Bearer eyJhbGciOiJIUzI1NiJ9 and ghp_secret123456 and sk-abc123")
  );
  assert.doesNotMatch(sanitized, /eyJhbGciOiJIUzI1NiJ9/);
  assert.doesNotMatch(sanitized, /ghp_secret123456/);
  assert.doesNotMatch(sanitized, /sk-abc123/);
  assert.match(sanitized, /\[REDACTED/);
});
