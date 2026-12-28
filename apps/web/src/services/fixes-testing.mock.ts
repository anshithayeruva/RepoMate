import type { GeneratedTest, ProposedFix, TestSuite } from "@/types";

/**
 * MOCK DATA FOR MODULE 3: FIXES & TESTING
 * Used only as a fallback when Module 3 backend endpoints are not yet available.
 * Note: Test execution results are never fabricated as passed; test execution
 * requires an actual backend run.
 */

export const MOCK_PROPOSED_FIXES: ProposedFix[] = [
  {
    id: "fix-104-v1",
    issueId: "issue-104",
    repositoryId: "repomate-core",
    title: "Deduplicate concurrent 401 token refresh calls with shared promise lock",
    summary:
      "Introduces an in-flight `refreshPromise` singleton in `apps/web/src/services/api.ts` so parallel 401 responses await a single token refresh before retrying.",
    explanation:
      "When multiple components mount simultaneously and receive 401 Unauthorized, each caller previously threw or triggered an independent refresh. By storing the active refresh promise in module scope and clearing it in `finally`, all concurrent callers share one refresh cycle.",
    confidenceLevel: 94,
    status: "proposed",
    progress: 100,
    createdAt: "2026-12-28T05:10:00.000Z",
    updatedAt: "2026-12-28T05:10:00.000Z",
    approval: {
      status: "pending",
      appliedByBackend: false,
    },
    files: [
      {
        id: "fc-api-ts",
        filePath: "apps/web/src/services/api.ts",
        changeType: "modified",
        summary: "Add shared refreshTokenPromise lock and retry once on 401.",
        aiExplanation:
          "Prevents race conditions during parallel API hydration by queuing concurrent 401s behind a single refresh request.",
        diff: {
          filePath: "apps/web/src/services/api.ts",
          language: "typescript",
          additions: 14,
          deletions: 2,
          previousCode: `if (!response.ok) {
  let message = \`Request failed with status \${response.status}\`;
  throw new ApiClientError(message, response.status, code);
}`,
          proposedCode: `let refreshPromise: Promise<void> | null = null;

async function ensureTokenRefreshed(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = refreshAuthToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

if (response.status === 401 && !options._retried) {
  await ensureTokenRefreshed();
  return apiRequest<T>(path, { ...options, _retried: true });
}`,
          lines: [
            { type: "added", newLineNumber: 28, content: "let refreshPromise: Promise<void> | null = null;" },
            { type: "added", newLineNumber: 29, content: "" },
            { type: "added", newLineNumber: 30, content: "async function ensureTokenRefreshed(): Promise<void> {" },
            { type: "added", newLineNumber: 31, content: "  if (!refreshPromise) {" },
            { type: "added", newLineNumber: 32, content: "    refreshPromise = refreshAuthToken().finally(() => {" },
            { type: "added", newLineNumber: 33, content: "      refreshPromise = null;" },
            { type: "added", newLineNumber: 34, content: "    });" },
            { type: "added", newLineNumber: 35, content: "  }" },
            { type: "added", newLineNumber: 36, content: "  return refreshPromise;" },
            { type: "added", newLineNumber: 37, content: "}" },
            { type: "context", oldLineNumber: 58, newLineNumber: 68, content: "  if (!response.ok) {" },
            { type: "added", newLineNumber: 69, content: "    if (response.status === 401 && !options._retried) {" },
            { type: "added", newLineNumber: 70, content: "      await ensureTokenRefreshed();" },
            { type: "added", newLineNumber: 71, content: "      return apiRequest<T>(path, { ...options, _retried: true });" },
            { type: "added", newLineNumber: 72, content: "    }" },
            { type: "removed", oldLineNumber: 59, content: "    let message = `Request failed with status ${response.status}`;" },
            { type: "removed", oldLineNumber: 60, content: "    throw new ApiClientError(message, response.status, code);" },
            { type: "added", newLineNumber: 73, content: "    let message = `Request failed with status ${response.status}`;" },
            { type: "added", newLineNumber: 74, content: "    throw new ApiClientError(message, response.status, code);" },
            { type: "context", oldLineNumber: 61, newLineNumber: 75, content: "  }" },
          ],
        },
      },
    ],
  },
];

export const MOCK_GENERATED_TESTS: GeneratedTest[] = [
  {
    id: "test-104-1",
    fixId: "fix-104-v1",
    issueId: "issue-104",
    name: "deduplicates concurrent 401 refresh calls",
    description: "Fires 3 parallel apiRequest calls that initially return 401 and verifies refreshAuthToken is called only once.",
    category: "unit",
    expectedBehavior: "All 3 requests succeed after a single token refresh.",
    filePath: "apps/web/src/services/__tests__/api.test.ts",
    framework: "Vitest",
    status: "generated",
    code: `it("deduplicates concurrent 401 refresh calls", async () => {
  const results = await Promise.all([
    apiRequest("/repositories"),
    apiRequest("/dashboard/stats"),
    apiRequest("/user/profile"),
  ]);
  expect(refreshSpy).toHaveBeenCalledTimes(1);
  expect(results).toHaveLength(3);
});`,
  },
  {
    id: "test-104-2",
    fixId: "fix-104-v1",
    issueId: "issue-104",
    name: "does not infinite-loop if retried request still returns 401",
    description: "Ensures _retried flag prevents infinite retry loops when refresh token itself is invalid.",
    category: "edge_case",
    expectedBehavior: "Throws ApiClientError with status 401 after 1 retry.",
    filePath: "apps/web/src/services/__tests__/api.test.ts",
    framework: "Vitest",
    status: "generated",
    code: `it("does not infinite-loop if retried request still returns 401", async () => {
  await expect(apiRequest("/repositories")).rejects.toThrow("401");
  expect(fetchSpy).toHaveBeenCalledTimes(2);
});`,
  },
];

export const MOCK_TEST_SUITES: TestSuite[] = [
  {
    id: "suite-api-unit",
    name: "API Client Unit & Regression Suite",
    framework: "Vitest",
    filePath: "apps/web/src/services/__tests__/api.test.ts",
    testCount: 2,
  },
];
