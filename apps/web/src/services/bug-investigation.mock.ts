import type {
  GitHubIssue,
  ImpactAnalysis,
  IssueInvestigation,
  RootCauseReport,
} from "@/types";

/**
 * MOCK DATA FOR MODULE 2: BUG INVESTIGATION
 * Used only as a fallback when backend endpoints are not yet available
 * or when NEXT_PUBLIC_USE_MOCK_DATA=true.
 */

export const MOCK_ISSUES: GitHubIssue[] = [
  {
    id: "issue-104",
    number: 104,
    title: "Session token refresh race condition causes 401 on parallel API calls",
    description:
      "When multiple React components mount simultaneously and fire parallel API requests with an expired access token, the auth interceptor triggers multiple concurrent refresh requests. The first refresh succeeds and invalidates the old refresh token, causing subsequent parallel requests to fail with 401 Unauthorized.",
    repositoryId: "repomate-core",
    repositoryName: "anshithayeruva/RepoMate",
    githubUrl: "https://github.com/anshithayeruva/RepoMate/issues/104",
    labels: ["bug", "auth", "race-condition"],
    assignees: ["ujwal-m"],
    priority: "critical",
    status: "investigated",
    investigationStatus: "completed",
    errorLogs: `ApiClientError: Request failed with status 401
    at apiRequest (apps/web/src/services/api.ts:68:11)
    at async Promise.all (index 1)
    at async DashboardLoader (apps/web/src/app/dashboard/page.tsx:34:18)`,
    createdAt: "2026-12-26T09:15:00.000Z",
    updatedAt: "2026-12-28T04:10:00.000Z",
  },
  {
    id: "issue-109",
    number: 109,
    title: "Repository indexing worker hangs on repositories with circular symlinks",
    description:
      "During AST traversal in the repository indexer, encountering a circular symlink in node_modules or vendor directories causes infinite recursion and eventually exhausts the Node.js heap.",
    repositoryId: "repomate-core",
    repositoryName: "anshithayeruva/RepoMate",
    githubUrl: "https://github.com/anshithayeruva/RepoMate/issues/109",
    labels: ["bug", "indexer", "performance"],
    assignees: ["anshithayeruva"],
    priority: "high",
    status: "in_progress",
    investigationStatus: "in_progress",
    errorLogs: `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
    at walkDirectory (apps/api/src/modules/indexing/walker.ts:42:15)`,
    createdAt: "2026-12-27T14:22:00.000Z",
    updatedAt: "2026-12-28T05:00:00.000Z",
  },
  {
    id: "issue-112",
    number: 112,
    title: "Dependency graph edge labels overlap on dense modules",
    description:
      "When a module has more than 15 outgoing imports, the SVG edge labels in the dependency graph overlap and become unreadable.",
    repositoryId: "repomate-core",
    repositoryName: "anshithayeruva/RepoMate",
    githubUrl: "https://github.com/anshithayeruva/RepoMate/issues/112",
    labels: ["ui", "graph", "enhancement"],
    assignees: [],
    priority: "medium",
    status: "open",
    investigationStatus: "not_started",
    createdAt: "2026-12-28T01:45:00.000Z",
    updatedAt: "2026-12-28T01:45:00.000Z",
  },
  {
    id: "issue-98",
    number: 98,
    title: "File tree search does not clear highlight when query is emptied",
    description:
      "Clearing the search input in FileTreeExplorer leaves the previous match highlight active until the component re-mounts.",
    repositoryId: "repomate-core",
    repositoryName: "anshithayeruva/RepoMate",
    githubUrl: "https://github.com/anshithayeruva/RepoMate/issues/98",
    labels: ["ui", "good-first-issue"],
    assignees: ["ujwal-m"],
    priority: "low",
    status: "closed",
    investigationStatus: "completed",
    createdAt: "2026-12-20T11:10:00.000Z",
    updatedAt: "2026-12-24T16:30:00.000Z",
  },
];

export const MOCK_INVESTIGATIONS: Record<string, IssueInvestigation> = {
  "issue-104": {
    id: "inv-104",
    issueId: "issue-104",
    repositoryId: "repomate-core",
    status: "completed",
    progress: 100,
    startedAt: "2026-12-28T04:05:00.000Z",
    completedAt: "2026-12-28T04:06:12.000Z",
    stages: [
      {
        id: "issue_understanding",
        name: "Issue Understanding",
        description: "Parse issue description, error logs, and reproduction steps.",
        status: "completed",
        startedAt: "2026-12-28T04:05:00.000Z",
        completedAt: "2026-12-28T04:05:08.000Z",
        message: "Identified concurrent 401 failure pattern during token refresh.",
      },
      {
        id: "repo_context_retrieval",
        name: "Repository Context Retrieval",
        description: "Retrieve indexed repository structure and dependency graph.",
        status: "completed",
        startedAt: "2026-12-28T04:05:08.000Z",
        completedAt: "2026-12-28T04:05:19.000Z",
        message: "Loaded 48 indexed files and 78 dependency edges.",
      },
      {
        id: "relevant_code_identification",
        name: "Relevant Code Identification",
        description: "Locate candidate files, handlers, and call sites.",
        status: "completed",
        startedAt: "2026-12-28T04:05:19.000Z",
        completedAt: "2026-12-28T04:05:34.000Z",
        message: "Found 3 relevant files in apps/web/src/services/ and auth.",
      },
      {
        id: "bug_analysis",
        name: "Bug Analysis",
        description: "Analyze control flow, state transitions, and error propagation.",
        status: "completed",
        startedAt: "2026-12-28T04:05:34.000Z",
        completedAt: "2026-12-28T04:05:49.000Z",
        message: "Detected missing mutex/in-flight promise deduplication.",
      },
      {
        id: "root_cause_detection",
        name: "Root Cause Detection",
        description: "Pinpoint the exact root cause with supporting code evidence.",
        status: "completed",
        startedAt: "2026-12-28T04:05:49.000Z",
        completedAt: "2026-12-28T04:06:01.000Z",
        message: "Root cause verified in apiRequest() token refresh path.",
      },
      {
        id: "affected_module_identification",
        name: "Affected Module Identification",
        description: "Map direct and indirect downstream module impact.",
        status: "completed",
        startedAt: "2026-12-28T04:06:01.000Z",
        completedAt: "2026-12-28T04:06:12.000Z",
        message: "Mapped 4 affected modules across web services and dashboard.",
      },
    ],
    timeline: [
      {
        id: "ev-1",
        timestamp: "2026-12-28T04:05:00.000Z",
        stageId: "issue_understanding",
        title: "Investigation started",
        detail: "Analyzing GitHub Issue #104 for anshithayeruva/RepoMate.",
        type: "info",
      },
      {
        id: "ev-2",
        timestamp: "2026-12-28T04:05:20.000Z",
        stageId: "relevant_code_identification",
        title: "Candidate files matched",
        detail: "Matched apps/web/src/services/api.ts and repository.service.ts.",
        type: "info",
      },
      {
        id: "ev-3",
        timestamp: "2026-12-28T04:05:50.000Z",
        stageId: "root_cause_detection",
        title: "Root cause confirmed",
        detail: "No shared refresh promise lock exists when 401 responses arrive concurrently.",
        type: "success",
      },
      {
        id: "ev-4",
        timestamp: "2026-12-28T04:06:12.000Z",
        stageId: "affected_module_identification",
        title: "Impact analysis complete",
        detail: "4 modules identified (2 direct, 2 indirect).",
        type: "success",
      },
    ],
    report: {
      issueId: "issue-104",
      repositoryId: "repomate-core",
      problemSummary:
        "Parallel API requests fired with an expired access token each independently trigger a token refresh, causing token rotation conflicts and 401 errors.",
      observedSymptoms: [
        "Second and third parallel requests fail with HTTP 401 Unauthorized.",
        "Dashboard initial load intermittently shows an error state.",
        "Single sequential requests succeed without error.",
      ],
      technicalObservations: [
        "apiRequest() in apps/web/src/services/api.ts does not coordinate concurrent 401 retries.",
        "Each caller invokes fetch() independently without an in-flight refresh promise singleton.",
      ],
      relevantFiles: [
        "apps/web/src/services/api.ts",
        "apps/web/src/services/repository.service.ts",
        "apps/web/src/app/dashboard/page.tsx",
      ],
      codeEvidence: [
        {
          id: "ce-1",
          filePath: "apps/web/src/services/api.ts",
          functionName: "apiRequest",
          startLine: 52,
          endLine: 72,
          language: "typescript",
          relevanceReason: "Handles HTTP response status checks without queuing concurrent 401 retries.",
          isVerified: true,
          snippet: `const response = await fetch(url.toString(), {
  ...options,
  headers,
  body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
});

if (!response.ok) {
  let message = \`Request failed with status \${response.status}\`;
  // No shared refresh lock or retry queue for 401 responses
  throw new ApiClientError(message, response.status, code);
}`,
        },
      ],
      aiHypotheses: [
        {
          id: "hyp-1",
          title: "Missing in-flight refresh promise deduplication",
          description:
            "Introducing a shared refreshPromise singleton in the API client will queue concurrent 401 callers behind a single refresh call.",
          likelihood: "high",
        },
        {
          id: "hyp-2",
          title: "Backend refresh token rotation window too strict",
          description:
            "If the backend immediately revokes the previous refresh token without a grace window, any concurrent request will be rejected.",
          likelihood: "medium",
        },
      ],
      confidenceLevel: 92,
      generatedAt: "2026-12-28T04:06:12.000Z",
    },
  },
};

export const MOCK_ROOT_CAUSES: Record<string, RootCauseReport> = {
  "issue-104": {
    id: "rc-104",
    issueId: "issue-104",
    repositoryId: "repomate-core",
    summary: "Concurrent 401 responses trigger uncoordinated token refresh calls",
    explanation:
      "The centralized API client (`apiRequest`) lacks an in-flight refresh lock. When multiple requests fail with 401 simultaneously, each caller attempts to refresh or throws immediately without waiting for a single shared refresh operation.",
    primaryFile: "apps/web/src/services/api.ts",
    primaryFunction: "apiRequest",
    howItOccurs:
      "1. User navigates to Dashboard, which mounts multiple widgets.\n2. Each widget calls a service function in parallel.\n3. All requests carry the same expired token.\n4. The server returns 401 to all requests.\n5. Without a shared refresh mutex, concurrent refresh/retry attempts collide.",
    triggeringConditions: [
      "Access token expires while the user is idle.",
      "Page mounts 2+ components that issue parallel API requests on load.",
      "Backend enforces single-use refresh token rotation.",
    ],
    confidenceLevel: 92,
    evidence: [
      {
        id: "rc-ev-1",
        filePath: "apps/web/src/services/api.ts",
        functionName: "apiRequest",
        startLine: 52,
        endLine: 72,
        language: "typescript",
        relevanceReason: "Direct throw on !response.ok without 401 deduplication.",
        isVerified: true,
        snippet: `if (!response.ok) {
  let message = \`Request failed with status \${response.status}\`;
  throw new ApiClientError(message, response.status, code);
}`,
      },
    ],
    flow: {
      reportedIssue: "Parallel API calls fail with 401 Unauthorized on page load",
      symptoms: [
        "Intermittent 401 errors on Dashboard",
        "Works when requests run sequentially",
      ],
      relevantCode: "apps/web/src/services/api.ts → apiRequest()",
      rootCause: "Missing shared in-flight token refresh promise / mutex",
    },
    generatedAt: "2026-12-28T04:06:12.000Z",
  },
};

export const MOCK_IMPACT_ANALYSES: Record<string, ImpactAnalysis> = {
  "issue-104": {
    issueId: "issue-104",
    repositoryId: "repomate-core",
    totalAffectedFiles: 4,
    totalAffectedModules: 4,
    directDependenciesCount: 2,
    indirectDependenciesCount: 2,
    generatedAt: "2026-12-28T04:06:12.000Z",
    modules: [
      {
        id: "mod-api",
        name: "API Client",
        filePath: "apps/web/src/services/api.ts",
        description: "Centralized HTTP fetch wrapper and error normalizer.",
        whyAffected: "Primary location of the missing 401 refresh lock.",
        impactLevel: "high",
        dependencyType: "direct",
        relatedDependencies: ["fetch", "ApiClientError"],
        relatedFunctions: ["apiRequest", "isMockMode"],
        evidence: "All service modules import apiRequest() from this file.",
      },
      {
        id: "mod-repo-svc",
        name: "Repository Service",
        filePath: "apps/web/src/services/repository.service.ts",
        description: "Fetches repository list, files, and metadata.",
        whyAffected: "Calls apiRequest() directly during initial page hydration.",
        impactLevel: "high",
        dependencyType: "direct",
        relatedDependencies: ["apps/web/src/services/api.ts"],
        relatedFunctions: ["listRepositories", "getRepositoryById"],
        evidence: "listRepositories() is invoked alongside stats on Dashboard.",
      },
      {
        id: "mod-dashboard",
        name: "Dashboard Page",
        filePath: "apps/web/src/app/dashboard/page.tsx",
        description: "Main overview page displaying repository metrics.",
        whyAffected: "Fires parallel service calls on mount, triggering the race.",
        impactLevel: "medium",
        dependencyType: "indirect",
        relatedDependencies: ["apps/web/src/services/repository.service.ts"],
        relatedFunctions: ["DashboardPage"],
        evidence: "Stack trace originates from DashboardLoader.",
      },
      {
        id: "mod-repo-explorer",
        name: "Repository Explorer",
        filePath: "apps/web/src/app/repositories/page.tsx",
        description: "Lists connected repositories and indexing status.",
        whyAffected: "Depends on repository.service.ts for data fetching.",
        impactLevel: "low",
        dependencyType: "indirect",
        relatedDependencies: ["apps/web/src/services/repository.service.ts"],
        relatedFunctions: ["RepositoriesPage"],
        evidence: "Uses listRepositories() on mount.",
      },
    ],
    graphNodes: [
      {
        id: "mod-api",
        label: "api.ts",
        filePath: "apps/web/src/services/api.ts",
        impactLevel: "high",
        isRootCause: true,
      },
      {
        id: "mod-repo-svc",
        label: "repository.service.ts",
        filePath: "apps/web/src/services/repository.service.ts",
        impactLevel: "high",
      },
      {
        id: "mod-dashboard",
        label: "dashboard/page.tsx",
        filePath: "apps/web/src/app/dashboard/page.tsx",
        impactLevel: "medium",
      },
      {
        id: "mod-repo-explorer",
        label: "repositories/page.tsx",
        filePath: "apps/web/src/app/repositories/page.tsx",
        impactLevel: "low",
      },
    ],
    graphEdges: [
      {
        id: "e-1",
        source: "mod-repo-svc",
        target: "mod-api",
        relationship: "imports",
      },
      {
        id: "e-2",
        source: "mod-dashboard",
        target: "mod-repo-svc",
        relationship: "calls",
      },
      {
        id: "e-3",
        source: "mod-repo-explorer",
        target: "mod-repo-svc",
        relationship: "calls",
      },
    ],
  },
};
