import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowBodySchema } from "@repomate/shared";
import { SPECIALIZED_AGENTS } from "../src/modules/agents/services/agent-registry.service";
import { WorkflowEventService } from "../src/modules/agents/services/workflow-event.service";
import { VerificationAgent } from "../src/modules/agents/specialized/verification.agent";
import { sanitizeAgentError } from "../src/modules/agents/utils/agent-error-handler";
import { createWorkflowLog } from "../src/modules/agents/utils/execution-logger";
import { evaluateVerificationResult } from "../src/modules/agents/utils/result-validator";
import {
  calculateWorkflowProgress,
  canTransitionStage,
  canTransitionWorkflow,
} from "../src/modules/agents/utils/workflow-validator";

test("Agent Registry defines all 9 unique specialized agents", () => {
  assert.equal(SPECIALIZED_AGENTS.length, 9);
  const ids = new Set(SPECIALIZED_AGENTS.map((a) => a.id));
  assert.equal(ids.size, 9);
  assert.ok(ids.has("repository-agent"));
  assert.ok(ids.has("verification-agent"));
});

test("Workflow and stage state transition guards enforce valid transitions", () => {
  assert.equal(canTransitionWorkflow("pending", "running"), true);
  assert.equal(canTransitionWorkflow("completed", "running"), false);
  assert.equal(canTransitionStage("pending", "running"), true);
  assert.equal(canTransitionStage("completed", "failed"), false);
});

test("calculateWorkflowProgress computes progress from actual stage statuses", () => {
  assert.equal(calculateWorkflowProgress([]), 0);
  assert.equal(
    calculateWorkflowProgress([
      { status: "completed" },
      { status: "completed" },
      { status: "running" },
      { status: "pending" },
    ]),
    50
  );
});

test("evaluateVerificationResult and VerificationAgent require verified evidence and passing tests", async () => {
  const unverified = evaluateVerificationResult({
    hasVerifiedRootCauseEvidence: true,
    hasProposedFix: true,
    fixApproved: false,
    testExecution: null,
  });
  assert.equal(unverified.verified, false);
  assert.ok(unverified.unresolvedIssues.length >= 1);

  const agent = new VerificationAgent();
  const verified = await agent.execute({
    rootCause: {
      id: "rc-1",
      issueId: "issue-1",
      repositoryId: "repo-1",
      summary: "Missing null check",
      explanation: "Explained",
      primaryFile: "src/auth.ts",
      primaryFunction: "login",
      howItOccurs: "Occurs on empty token",
      triggeringConditions: [],
      confidenceLevel: 85,
      insufficientEvidence: false,
      evidence: [
        {
          id: "ev-1",
          filePath: "src/auth.ts",
          startLine: 1,
          endLine: 5,
          snippet: "return token.trim();",
          language: "TypeScript",
          relevanceReason: "Unchecked token",
          isVerified: true,
        },
      ],
      flow: { reportedIssue: "", symptoms: [], relevantCode: "", rootCause: "" },
      generatedAt: new Date().toISOString(),
    },
    hasProposedFix: true,
    fixApproved: true,
    testExecution: {
      id: "exec-1",
      fixId: "fix-1",
      suiteId: "suite-1",
      repositoryId: "repo-1",
      status: "completed",
      progress: 100,
      totalTests: 3,
      passedTests: 3,
      failedTests: 0,
      skippedTests: 0,
      durationMs: 120,
      results: [],
      logs: [],
      startedAt: new Date().toISOString(),
    },
  });

  assert.equal(verified.verified, true);
  assert.equal(verified.unresolvedIssues.length, 0);
});

test("WorkflowEventService emits SSE updates to workflow and orchestrator listeners", () => {
  const events = new WorkflowEventService();
  let workflowCalls = 0;
  let globalCalls = 0;

  const unsub1 = events.subscribeToWorkflow("wf-1", () => {
    workflowCalls += 1;
  });
  const unsub2 = events.subscribeToAllWorkflows(() => {
    globalCalls += 1;
  });

  events.emitWorkflowUpdate({
    id: "wf-1",
    repositoryId: "repo-1",
    repositoryName: "org/repo",
    investigationRef: "inv-1",
    status: "running",
    currentStage: "Code Analysis",
    progress: 25,
    assignedAgentIds: ["code-analysis-agent"],
    startedAt: new Date().toISOString(),
    stages: [],
    logs: [],
  });

  unsub1();
  unsub2();

  assert.equal(workflowCalls, 1);
  assert.equal(globalCalls, 1);
});

test("createWorkflowBodySchema validates required fields and sanitizeAgentError redacts secrets", () => {
  assert.equal(createWorkflowBodySchema.safeParse({ repositoryId: "", investigationId: "inv-1" }).success, false);
  assert.equal(
    createWorkflowBodySchema.safeParse({ repositoryId: "repo-1", investigationId: "inv-1" }).success,
    true
  );

  const sanitized = sanitizeAgentError(new Error("AIzaSySecretKey123 and Bearer jwt.token"));
  assert.doesNotMatch(sanitized, /AIzaSySecretKey123/);
  assert.doesNotMatch(sanitized, /jwt\.token/);

  const log = createWorkflowLog({
    agentId: "repository-agent",
    agentName: "Repository Agent",
    stageName: "Repository Context Retrieval",
    level: "info",
    message: "Loaded repo",
  });
  assert.equal(log.agentId, "repository-agent");
});
