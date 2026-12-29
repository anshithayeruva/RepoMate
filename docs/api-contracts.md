# RepoMate API Contracts — Module 1: Repositories

Base URL: `http://localhost:4000/api`  
Content-Type: `application/json`

All error responses share the standard envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | NOT_FOUND | BAD_REQUEST | CONFLICT | UNAUTHORIZED | EXTERNAL_SERVICE_ERROR | ROUTE_NOT_FOUND | INTERNAL_ERROR",
    "message": "Human-readable error description",
    "details": {}
  }
}
```

---

## 1. Health Check

### `GET /api/health`
Returns API and PostgreSQL connectivity status.

**Response `200 OK`**
```json
{
  "status": "ok",
  "service": "repomate-api",
  "module": "Module 1 - Repositories",
  "database": "connected",
  "timestamp": "2026-12-28T04:30:00.000Z"
}
```

---

## 2. GitHub Integration

### `GET /api/github/status`
Checks whether `GITHUB_TOKEN` or GitHub App credentials are configured on the backend.

**Response `200 OK`**
```json
{
  "configured": true,
  "provider": "github"
}
```

### `GET /api/github/metadata`
Fetches live repository metadata from GitHub REST API.

**Query Parameters**
- `url` (required): GitHub URL (`https://github.com/owner/repo`) or `owner/repo` slug
- `branch` (optional): Branch name (defaults to repository default branch)

**Headers (optional)**
- `X-GitHub-Token`: Per-request GitHub token for private repositories

**Response `200 OK`**
```json
{
  "owner": "anshithayeruva",
  "name": "RepoMate",
  "fullName": "anshithayeruva/RepoMate",
  "description": "AI-powered software engineering companion",
  "defaultBranch": "main",
  "visibility": "public",
  "url": "https://github.com/anshithayeruva/RepoMate",
  "primaryLanguage": "TypeScript",
  "stars": 12,
  "lastCommitSha": "b472eb9",
  "lastCommitMessage": "chore: initial commit",
  "updatedAt": "2026-12-28T04:15:00.000Z"
}
```

**Error Responses**
- `400 BAD_REQUEST`: Invalid GitHub URL or missing `url`
- `401 UNAUTHORIZED`: GitHub token invalid
- `404 EXTERNAL_SERVICE_ERROR`: Repository not found or inaccessible

---

## 3. Repositories

### `GET /api/repositories`
Lists all connected repositories ordered by `updatedAt` descending.

**Response `200 OK`**
```json
[
  {
    "id": "cm5...",
    "name": "RepoMate",
    "fullName": "anshithayeruva/RepoMate",
    "description": "AI-powered software engineering companion",
    "defaultBranch": "main",
    "provider": "github",
    "url": "https://github.com/anshithayeruva/RepoMate",
    "visibility": "public",
    "status": "indexed",
    "primaryLanguage": "TypeScript",
    "languages": [
      { "language": "TypeScript", "percentage": 85, "files": 42, "lines": 3820, "color": "#DCE7E8" }
    ],
    "totalFiles": 48,
    "totalLines": 4210,
    "totalSymbols": 164,
    "totalChunks": 210,
    "dependencyCount": 78,
    "circularDepsCount": 0,
    "stars": 12,
    "lastCommitSha": "d84e19c",
    "lastCommitMessage": "feat(web): implement Module 1 repositories frontend",
    "lastIndexedAt": "2026-12-28T04:20:00.000Z",
    "updatedAt": "2026-12-28T04:20:00.000Z"
  }
]
```

### `POST /api/repositories`
Connects a repository, stores metadata in PostgreSQL, and triggers automated indexing.

**Request Body**
```json
{
  "url": "https://github.com/anshithayeruva/RepoMate",
  "branch": "main",
  "provider": "github",
  "visibility": "public",
  "accessToken": "optional_pat_token"
}
```

**Response `201 Created`**  
Returns the connected `Repository` object with `status: "indexing"` or `"queued"`.

**Error Responses**
- `400 VALIDATION_ERROR`: Invalid `url` or `provider`
- `401 UNAUTHORIZED`: Private repo without valid token

### `GET /api/repositories/:repoId`
Returns details for a single repository by `id` or `slug`.

**Path Parameters**
- `repoId` (required): Repository ID or slug

**Response `200 OK`**  
Returns a `Repository` object.

**Error Responses**
- `404 NOT_FOUND`: Repository not found

### `DELETE /api/repositories/:repoId`
Disconnects a repository and cascades deletion of indexed files, symbols, chunks, dependencies, and embeddings.

**Response `204 No Content`**

### `GET /api/repositories/:repoId/files`
Returns the hierarchical indexed file tree (`FileTreeNode[]`).

**Response `200 OK`**
```json
[
  {
    "id": "dir-src",
    "name": "src",
    "path": "src",
    "type": "directory",
    "children": [
      {
        "id": "cm5file1",
        "name": "server.ts",
        "path": "src/server.ts",
        "type": "file",
        "language": "TypeScript",
        "sizeBytes": 612,
        "lines": 24,
        "symbolCount": 2,
        "indexed": true
      }
    ]
  }
]
```

### `GET /api/repositories/:repoId/files/content`
Returns stored source content and extracted symbol names for a file.

**Query Parameters**
- `path` (required): Repository-relative file path (e.g., `src/server.ts`)

**Response `200 OK`**
```json
{
  "path": "src/server.ts",
  "language": "TypeScript",
  "lines": 24,
  "sizeBytes": 612,
  "lastModified": "2026-12-28T04:20:00.000Z",
  "content": "...",
  "symbols": ["shutdown"]
}
```

**Error Responses**
- `400 BAD_REQUEST`: Missing `path` query parameter
- `404 NOT_FOUND`: Repository or file not found

---

## 4. Automated Indexing

### `GET /api/repositories/:repoId/indexing/status`
Returns the latest indexing job status, stage breakdown, and logs (`IndexingStatus`).

**Response `200 OK`**
```json
{
  "repoId": "cm5...",
  "jobId": "cm5job...",
  "state": "indexed",
  "progress": 100,
  "currentStage": "completed",
  "startedAt": "2026-12-28T04:19:00.000Z",
  "finishedAt": "2026-12-28T04:20:00.000Z",
  "filesProcessed": 48,
  "totalFiles": 48,
  "symbolsExtracted": 164,
  "chunksGenerated": 210,
  "embeddingsStored": 210,
  "errorsCount": 0,
  "warningsCount": 0,
  "stages": [],
  "logs": []
}
```

### `GET /api/repositories/:repoId/indexing/history`
Returns completed/failed historical indexing runs (`IndexingRunSummary[]`).

**Response `200 OK`**
```json
[
  {
    "jobId": "cm5job...",
    "commitSha": "d84e19c",
    "branch": "main",
    "trigger": "manual",
    "state": "indexed",
    "startedAt": "2026-12-28T04:19:00.000Z",
    "durationSec": 12,
    "filesChanged": 48,
    "chunksGenerated": 210
  }
]
```

### `POST /api/repositories/:repoId/indexing/reindex`
Triggers a new background re-indexing job.

**Request Body (optional)**
```json
{
  "branch": "main",
  "trigger": "manual"
}
```

**Response `202 Accepted`**
```json
{
  "jobId": "cm5job...",
  "startedAt": "2026-12-28T04:25:00.000Z"
}
```

**Error Responses**
- `404 NOT_FOUND`: Repository not found
- `409 CONFLICT`: Indexing is already in progress for this repository

---

## 5. Code Structure Analysis

### `GET /api/repositories/:repoId/structure`
Returns Tree-sitter AST analysis, module breakdown, complexity metrics, and extracted symbols (`StructureAnalysis`).

**Response `200 OK`**
```json
{
  "repoId": "cm5...",
  "analyzedAt": "2026-12-28T04:20:00.000Z",
  "totalModules": 6,
  "totalFiles": 48,
  "totalLines": 4210,
  "totalSymbols": 164,
  "averageComplexity": 2.4,
  "highComplexityCount": 3,
  "languages": [],
  "symbolBreakdown": [{ "kind": "function", "count": 62 }],
  "modules": [],
  "symbols": []
}
```

---

## 6. Dependency Graph

### `GET /api/repositories/:repoId/dependencies`
Returns the file/package dependency graph (`DependencyGraph`) including nodes, edges, and detected circular cycles.

**Response `200 OK`**
```json
{
  "repoId": "cm5...",
  "generatedAt": "2026-12-28T04:20:00.000Z",
  "totalNodes": 42,
  "totalEdges": 78,
  "circularCycles": [],
  "externalPackages": 12,
  "maxDepth": 6,
  "nodes": [],
  "edges": []
}
```

### `GET /api/repositories/:repoId/dependencies/lookup`
Returns direct dependencies (outgoing imports) and dependents (incoming importers) for a specific file.

**Query Parameters**
- `path` (required): Repository-relative file path

**Response `200 OK`**
```json
{
  "repoId": "cm5...",
  "filePath": "src/app.ts",
  "dependencies": [],
  "dependents": []
}
```

---

## 7. Semantic Code Search

### `GET /api/repositories/:repoId/search/suggestions`
Returns suggested natural-language search queries derived from the repository's indexed symbols.

**Response `200 OK`**
```json
[
  "How does RepositoryService (service) in src/modules work?"
]
```

### `POST /api/repositories/:repoId/search`
Executes pgvector cosine-similarity semantic search over indexed code chunks.

**Request Body**
```json
{
  "query": "how does tree-sitter parse functions and imports",
  "filters": {
    "languages": ["TypeScript"],
    "directories": ["src/modules"],
    "symbolKinds": ["class", "function", "service"],
    "minScore": 0.2,
    "limit": 20
  }
}
```

**Response `200 OK`**
```json
{
  "query": "how does tree-sitter parse functions and imports",
  "repoId": "cm5...",
  "latencyMs": 18,
  "totalMatches": 1,
  "results": [
    {
      "id": "cm5chunk...",
      "repoId": "cm5...",
      "filePath": "src/modules/code-structure/parser.service.ts",
      "symbolName": "ParserService",
      "symbolKind": "service",
      "language": "TypeScript",
      "directory": "src/modules",
      "score": 0.89,
      "lineStart": 62,
      "lineEnd": 120,
      "summary": "service ParserService in src/modules/code-structure/parser.service.ts",
      "reason": "Matched terms (tree, parse, imports) with cosine similarity 0.89",
      "snippet": "...",
      "matchedTerms": ["tree", "parse", "imports"]
    }
  ]
}
```

---

## 8. Module 2: Bug Investigation

Base path: `/api/bug-investigation`

### 8.1 GitHub Issues

#### `GET /api/bug-investigation/issues` & `GET /api/bug-investigation/repositories/:repositoryId/issues`
Lists synchronized GitHub issues (excluding pull requests) with filtering and pagination.

**Query Parameters**
- `repositoryId` (optional when using `/issues`)
- `status`: `all | open | closed | in_progress | investigated`
- `priority`: `all | critical | high | medium | low`
- `search`: keyword or issue number
- `page` (default `1`), `limit` (default `30`, max `100`)

**Response `200 OK`**
Returns `GitHubIssue[]`.

#### `GET /api/bug-investigation/issues/:issueId` & `GET /api/bug-investigation/repositories/:repositoryId/issues/:issueNumber`
Fetches a single issue by internal ID or GitHub issue number.

**Headers (optional)**: `X-GitHub-Token`

#### `GET /api/bug-investigation/repositories/:repositoryId/issues/:issueNumber/comments`
Fetches and caches GitHub issue discussion comments (`GitHubIssueComment[]`).

#### `POST /api/bug-investigation/issues/sync` & `POST /api/bug-investigation/repositories/:repositoryId/issues/sync`
Synchronizes GitHub issues for a connected repository into PostgreSQL (excluding pull requests).

**Request Body**
```json
{
  "repositoryId": "cm5...",
  "state": "all"
}
```

### 8.2 Bug Analysis & LangGraph Orchestration

#### `POST /api/bug-investigation/analysis/start` & `POST /api/bug-investigation/issues/:issueId/investigate`
Starts an asynchronous 9-stage LangGraph.js bug investigation (rate-limited: 15 requests/min).

**Request Body**
```json
{
  "issueId": "cm5issue...",
  "repositoryId": "cm5repo..."
}
```

**Response `202 Accepted`**
Returns `IssueInvestigation` with `status: "pending"` and 9 stage records.

**Error Responses**
- `404 NOT_FOUND`: Issue or repository not found
- `409 CONFLICT`: Investigation already running for this issue
- `429 RATE_LIMIT_EXCEEDED`: Rate limit exceeded

#### `GET /api/bug-investigation/analysis/:issueId` & `GET /api/bug-investigation/investigations/:investigationId`
Returns the `IssueInvestigation` state, stages, timeline, and `BugAnalysisReport`.

#### `GET /api/bug-investigation/investigations/:investigationId/progress`
Returns lightweight stage progress and timeline summary.

#### `GET /api/bug-investigation/analysis/:issueId/stream` & `GET /api/bug-investigation/investigations/:investigationId/stream`
Server-Sent Events (`text/event-stream`) stream emitting `IssueInvestigation` JSON snapshots as each LangGraph stage transitions.

### 8.3 Root Cause Analysis

#### `GET /api/bug-investigation/root-cause/:issueId` & `GET /api/bug-investigation/investigations/:investigationId/root-cause`
Returns the `RootCauseReport` with verified code evidence, triggering conditions, confidence score, and `evidenceVerificationStatus` (`verified | partially_verified | hypothesis_only | insufficient_evidence`).

### 8.4 Affected Modules

#### `GET /api/bug-investigation/affected-modules/:issueId` & `GET /api/bug-investigation/investigations/:investigationId/affected-modules`
Returns `ImpactAnalysis` computed by traversing Module 1's dependency graph (direct and indirect reverse dependencies, impact levels, and graph nodes/edges).

---

## 9. Module 3: Fixes & Testing

Base path: `/api/fixes-testing`

### 9.1 AI Fix Generation

- `POST /api/fixes-testing/investigations/:investigationId/generate-fix` & `POST /api/fixes-testing/fixes/generate` — Generates a minimal, validated `ProposedFix` (`status: "proposed"`, `approval.status: "pending"`). Rate-limited.
- `GET /api/fixes-testing/fixes?issueId=...` & `GET /api/fixes-testing/investigations/:investigationId/fixes` — Lists proposed fixes.
- `GET /api/fixes-testing/fixes/:fixId` — Returns a single `ProposedFix` with diffs and approval state.
- `POST /api/fixes-testing/fixes/:fixId/regenerate` — Creates a new versioned `ProposedFix`.

### 9.2 Code Changes & Approval

- `GET /api/fixes-testing/fixes/:fixId/diff` — Returns structured `FixDiffResponse` (`files`, `unifiedDiff`, `lines`, `statistics`).
- `GET /api/fixes-testing/fixes/:fixId/files` — Returns `FixFileChange[]`.
- `GET /api/fixes-testing/fixes/:fixId/files/:fileId` — Returns a single `FixFileChange`.
- `POST /api/fixes-testing/fixes/:fixId/approval` (body: `{ "decision": "approved" | "rejected", "comment": "..." }`), `POST /api/fixes-testing/fixes/:fixId/approve`, `POST /api/fixes-testing/fixes/:fixId/reject` — Records explicit human review and audit log (`FixReview`).

### 9.3 Automated Test Generation

- `POST /api/fixes-testing/fixes/:fixId/generate-tests` & `POST /api/fixes-testing/tests/generate` — Detects framework (`vitest`, `jest`, `mocha`, `node:test`) and generates unit, regression, and edge-case tests (`GeneratedTest[]`).
- `GET /api/fixes-testing/fixes/:fixId/tests` & `GET /api/fixes-testing/tests?fixId=...` — Lists generated tests for a fix.
- `GET /api/fixes-testing/tests/:testId` — Returns a single `GeneratedTest`.
- `POST /api/fixes-testing/tests/:testId/approve` — Marks a generated test as approved.
- `GET /api/fixes-testing/suites?repositoryId=...` — Lists `TestSuite[]`.

### 9.4 Isolated Test Execution (Docker Sandbox)

- `POST /api/fixes-testing/fixes/:fixId/execute-tests` & `POST /api/fixes-testing/executions/run` — Executes approved fix + tests inside an isolated Docker container (`--network=none`, `--cpus=1`, `--memory=512m`, `--user=1000:1000`, 60s timeout). Requires explicit fix approval. Rate-limited.
- `GET /api/fixes-testing/executions?fixId=...` — Lists `TestExecution[]`.
- `GET /api/fixes-testing/executions/:executionId` — Returns `TestExecution` with results and logs.
- `GET /api/fixes-testing/executions/:executionId/results` — Returns `TestResult[]`.
- `GET /api/fixes-testing/executions/:executionId/logs` — Returns `TestExecutionLog[]`.
- `POST /api/fixes-testing/executions/:executionId/cancel` — Cancels a running execution and removes its container.
- `GET /api/fixes-testing/executions/:executionId/stream` — Server-Sent Events (`text/event-stream`) stream of `TestExecution` progress.

---

## 10. Module 4: AI Agents & Central Orchestrator

Base paths: `/api/agents` & `/api/orchestrator` (also mounted under `/api/agents/orchestrator`)

### 10.1 Agent Management

- `GET /api/agents` — Lists all 9 registered specialized AI agents (`Agent[]`).
- `GET /api/agents/:agentId` — Returns details for a specific agent (`Agent`).
- `GET /api/agents/:agentId/status` — Returns current agent status, enabled state, and active task.
- `PATCH /api/agents/:agentId/status` — Enables or disables an agent (`{ "isEnabled": boolean }`).
- `GET /api/agents/:agentId/executions` & `GET /api/agents/:agentId/history` — Returns `AgentExecution[]` history.
- `GET /api/agents/activities` & `GET /api/agents/:agentId/activity` — Returns `AgentActivity[]` logs.

### 10.2 Central Orchestrator & Workflows

- `GET /api/orchestrator/status` & `GET /api/agents/orchestrator/status` — Returns `OrchestratorStatus` (`online | busy`, workflow counts).
- `GET /api/orchestrator/overview` — Returns orchestrator summary, registered agent count, and recent workflows.
- `GET /api/agents/orchestrator/active-workflow` — Returns the currently running/waiting `Workflow` or latest workflow (`Workflow | null`).
- `POST /api/orchestrator/workflows` — Creates and starts a 9-stage LangGraph workflow (`{ "repositoryId", "investigationId", "issueId?" }`). Rate-limited; returns `202 Accepted`.
- `GET /api/orchestrator/workflows` — Lists paginated workflows (`?repositoryId=&status=&page=1&limit=25`).
- `GET /api/orchestrator/workflows/:workflowId` — Returns full `Workflow` with stages, logs, and result.
- `GET /api/orchestrator/workflows/:workflowId/progress` — Returns stage progress summary.
- `GET /api/orchestrator/workflows/:workflowId/stages` — Returns ordered `WorkflowStage[]`.
- `GET /api/orchestrator/workflows/:workflowId/agents` — Returns `Agent[]` assigned to the workflow.
- `GET /api/orchestrator/workflows/:workflowId/logs` — Returns `WorkflowLog[]`.
- `GET /api/orchestrator/workflows/:workflowId/result` — Returns `WorkflowResult`.
- `POST /api/orchestrator/workflows/:workflowId/cancel` — Safely cancels an active or waiting workflow.
- `GET /api/orchestrator/workflows/:workflowId/stream` & `GET /api/agents/orchestrator/stream` — Server-Sent Events (`text/event-stream`) stream of real-time `Workflow` progress with 15s heartbeat.

---

## 11. Dashboard & Settings

### 11.1 Dashboard (`/api/dashboard`)

- `GET /api/dashboard/overview` — Aggregates real persisted counts and recent activity across Modules 1–4 (`stats`, `repositories`, `recentIssues`, `recentInvestigations`, `recentFixes`, `recentExecutions`, `orchestrator`, `agentsSummary`).
- `GET /api/dashboard/stats` — Returns lightweight 6-card summary statistics (`totalRepositories`, `indexedRepositories`, `openIssues`, `totalInvestigations`, `generatedFixes`, `testsPassed`, `totalTestsExecuted`).

### 11.2 Settings (`/api/settings`)

- `GET /api/settings` — Returns persisted `WorkspaceSettings` and live `IntegrationHealthStatus` (without exposing secrets).
- `PATCH /api/settings` — Updates workspace preferences (`workspaceName`, `defaultBranch`, `autoIndexOnConnect`, `aiProvider`, `aiModel`, `requireFixApproval`, `requireTestApproval`, `sandboxTimeoutSec`, `sandboxMemoryMb`, `notificationsEnabled`).
- `POST /api/settings/test-connections` — Runs live health checks for Neon PostgreSQL, GitHub auth configuration, LLM key presence, and Docker daemon availability.




