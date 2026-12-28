import { prisma } from "@repomate/database";
import type { WorkflowStatus } from "@repomate/shared";
import { agentExecutionService } from "../services/agent-execution.service";
import { bugInvestigationAgent } from "../specialized/bug-investigation.agent";
import { codeAnalysisAgent } from "../specialized/code-analysis.agent";
import { fixGenerationAgent } from "../specialized/fix-generation.agent";
import { impactAnalysisAgent } from "../specialized/impact-analysis.agent";
import { repositoryAgent } from "../specialized/repository.agent";
import { rootCauseAgent } from "../specialized/root-cause.agent";
import { testExecutionAgent } from "../specialized/test-execution.agent";
import { testGenerationAgent } from "../specialized/test-generation.agent";
import { verificationAgent } from "../specialized/verification.agent";
import { sanitizeAgentError } from "../utils/agent-error-handler";
import { createWorkflowLog } from "../utils/execution-logger";
import { calculateWorkflowProgress } from "../utils/workflow-validator";
import {
  WORKFLOW_STAGE_DEFINITIONS,
  type OrchestratorGraphState,
} from "./orchestrator.state";

export interface OrchestratorNodeHooks {
  isCancelled: (workflowId: string) => boolean;
  emitWorkflow: (workflowId: string) => Promise<void>;
}

export function createOrchestratorNodes(hooks: OrchestratorNodeHooks) {
  const runTrackedStage = async <T extends Record<string, unknown>>(params: {
    state: OrchestratorGraphState;
    sequence: number;
    taskDescription: string;
    inputSummary: string;
    executor: () => Promise<{ data: T; outputSummary: string }>;
  }): Promise<{ ok: true; data: T } | { ok: false; status: WorkflowStatus; error: string }> => {
    const def = WORKFLOW_STAGE_DEFINITIONS.find((s) => s.sequence === params.sequence)!;
    const workflowId = params.state.workflowId;

    if (hooks.isCancelled(workflowId)) {
      await prisma.workflowStage.update({
        where: { workflowId_sequence: { workflowId, sequence: params.sequence } },
        data: { status: "cancelled" },
      });
      await prisma.workflow.update({
        where: { id: workflowId },
        data: { status: "cancelled", completedAt: new Date() },
      });
      await hooks.emitWorkflow(workflowId);
      return { ok: false, status: "cancelled", error: "Workflow cancelled by user" };
    }

    const stageRow = await prisma.workflowStage.findUniqueOrThrow({
      where: { workflowId_sequence: { workflowId, sequence: params.sequence } },
    });

    const startedAt = new Date();
    const startMs = Date.now();

    await prisma.workflowStage.update({
      where: { id: stageRow.id },
      data: {
        status: "running",
        startedAt,
        inputSummary: params.inputSummary,
      },
    });

    const startLog = createWorkflowLog({
      agentId: def.agentId,
      agentName: def.agentName,
      stageName: def.name,
      level: "info",
      message: params.taskDescription,
    });

    const currentLogs = [...params.state.logs, startLog];
    await prisma.workflow.update({
      where: { id: workflowId },
      data: {
        status: "running",
        currentStage: def.name,
        logs: currentLogs as unknown as object[],
      },
    });
    await hooks.emitWorkflow(workflowId);

    try {
      const wrapped = await agentExecutionService.runTrackedAgent({
        agentId: def.agentId,
        agentName: def.agentName,
        workflowId,
        stageId: stageRow.id,
        stageName: def.name,
        taskDescription: params.taskDescription,
        input: { summary: params.inputSummary },
        executor: async () => {
          const res = await params.executor();
          return { ...res.data, _summary: res.outputSummary };
        },
      });

      const durationMs = Date.now() - startMs;
      const outputSummary = String((wrapped as Record<string, unknown>)._summary ?? "Completed");

      await prisma.workflowStage.update({
        where: { id: stageRow.id },
        data: {
          status: "completed",
          completedAt: new Date(),
          durationMs,
          outputSummary,
        },
      });

      const allStages = await prisma.workflowStage.findMany({
        where: { workflowId },
        select: { status: true },
      });
      const progress = calculateWorkflowProgress(
        allStages.map((s) => ({ status: s.status as "pending" | "running" | "completed" }))
      );

      const doneLog = createWorkflowLog({
        agentId: def.agentId,
        agentName: def.agentName,
        stageName: def.name,
        level: "success",
        message: outputSummary,
      });

      await prisma.workflow.update({
        where: { id: workflowId },
        data: {
          progress,
          logs: [...currentLogs, doneLog] as unknown as object[],
        },
      });
      await hooks.emitWorkflow(workflowId);

      return { ok: true, data: wrapped };
    } catch (err) {
      const safeErr = sanitizeAgentError(err);
      const durationMs = Date.now() - startMs;

      await prisma.workflowStage.update({
        where: { id: stageRow.id },
        data: {
          status: "failed",
          error: safeErr,
          completedAt: new Date(),
          durationMs,
        },
      });

      const failLog = createWorkflowLog({
        agentId: def.agentId,
        agentName: def.agentName,
        stageName: def.name,
        level: "error",
        message: safeErr,
      });

      await prisma.workflow.update({
        where: { id: workflowId },
        data: {
          status: "failed",
          errorMessage: safeErr,
          completedAt: new Date(),
          logs: [...currentLogs, failLog] as unknown as object[],
        },
      });
      await hooks.emitWorkflow(workflowId);

      return { ok: false, status: "failed", error: safeErr };
    }
  };

  return {
    async repositoryContextNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 1,
        taskDescription: "Retrieving repository metadata, structure, and indexed files",
        inputSummary: `repositoryId=${state.repositoryId}`,
        executor: async () => {
          const data = await repositoryAgent.execute({ repositoryId: state.repositoryId });
          return {
            data: { payload: data },
            outputSummary: `Loaded ${data.fileCount} files and ${data.structure.totalSymbols} symbols.`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Repository Context Retrieval"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        repositoryContext: res.data.payload,
        completedStages: [...state.completedStages, "Repository Context Retrieval"],
      };
    },

    async issueUnderstandingNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 2,
        taskDescription: "Retrieving GitHub issue and bug investigation context",
        inputSummary: `issueId=${state.issueId}, investigationId=${state.investigationId}`,
        executor: async () => {
          const data = await bugInvestigationAgent.execute({
            issueId: state.issueId,
            investigationId: state.investigationId,
          });
          return {
            data: { payload: data },
            outputSummary: `Analyzed issue #${data.issue.number}: ${data.issue.title}`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Issue Understanding"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        issueContext: res.data.payload,
        completedStages: [...state.completedStages, "Issue Understanding"],
      };
    },

    async codeAnalysisNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 3,
        taskDescription: "Running semantic search and dependency analysis on relevant code",
        inputSummary: state.issueContext?.issue.title ?? state.investigationId,
        executor: async () => {
          const data = await codeAnalysisAgent.execute({
            repositoryId: state.repositoryId,
            query: state.issueContext?.issue.title ?? "",
          });
          return {
            data: { payload: data },
            outputSummary: `Identified ${data.relevantFiles.length} relevant files and ${data.dependencyCount} dependency edges.`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Code Analysis"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        codeAnalysis: res.data.payload,
        completedStages: [...state.completedStages, "Code Analysis"],
      };
    },

    async rootCauseNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 4,
        taskDescription: "Retrieving and evaluating root cause report with code evidence",
        inputSummary: `investigationId=${state.investigationId}`,
        executor: async () => {
          const data = await rootCauseAgent.execute({ investigationId: state.investigationId });
          return {
            data: { payload: data },
            outputSummary: `Root cause confidence ${data.confidenceLevel}% (${data.evidence.length} evidence item(s)).`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Root Cause Detection"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        rootCause: res.data.payload,
        completedStages: [...state.completedStages, "Root Cause Detection"],
      };
    },

    async impactAnalysisNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 5,
        taskDescription: "Detecting directly and indirectly affected modules",
        inputSummary: `investigationId=${state.investigationId}`,
        executor: async () => {
          const data = await impactAnalysisAgent.execute({
            investigationId: state.investigationId,
          });
          return {
            data: { payload: data },
            outputSummary: `Detected ${data.totalAffectedFiles} potentially affected file(s) across ${data.totalAffectedModules} module(s).`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Affected Module Identification"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        affectedModules: res.data.payload,
        completedStages: [...state.completedStages, "Affected Module Identification"],
      };
    },

    async fixGenerationNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 6,
        taskDescription: "Generating targeted code fix proposal (awaiting human approval)",
        inputSummary: `investigationId=${state.investigationId}`,
        executor: async () => {
          const data = await fixGenerationAgent.execute({
            investigationId: state.investigationId,
          });
          return {
            data: { payload: data },
            outputSummary: `Generated fix "${data.title}" (${data.files.length} file(s), approval: ${data.approval.status}).`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Fix Generation"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        proposedFix: res.data.payload,
        completedStages: [...state.completedStages, "Fix Generation"],
      };
    },

    async testGenerationNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 7,
        taskDescription: "Generating unit, regression, and edge-case test proposals",
        inputSummary: `fixId=${state.proposedFix?.id ?? ""}`,
        executor: async () => {
          if (!state.proposedFix) throw new Error("Missing proposed fix for test generation");
          const data = await testGenerationAgent.execute({ fixId: state.proposedFix.id });
          return {
            data: { payload: data },
            outputSummary: `Generated ${data.length} test proposal(s).`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Test Generation"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        generatedTests: res.data.payload,
        completedStages: [...state.completedStages, "Test Generation"],
      };
    },

    async testExecutionNode(state: OrchestratorGraphState) {
      if (!state.proposedFix) {
        return {
          executionStatus: "failed" as const,
          failedStages: [...state.failedStages, "Test Execution"],
          errors: [...state.errors, "No proposed fix available"],
        };
      }

      // Respect Module 3 human-approval boundary
      if (state.proposedFix.approval.status !== "approved") {
        const waitLog = createWorkflowLog({
          agentId: "test-execution-agent",
          agentName: "Test Execution Agent",
          stageName: "Test Execution",
          level: "warn",
          message: "Paused at human approval gate: fix must be explicitly approved before sandbox execution.",
        });

        await prisma.workflowStage.update({
          where: { workflowId_sequence: { workflowId: state.workflowId, sequence: 8 } },
          data: {
            status: "waiting",
            outputSummary: "Awaiting human approval of proposed fix.",
          },
        });

        await prisma.workflow.update({
          where: { id: state.workflowId },
          data: {
            status: "waiting",
            currentStage: "Test Execution",
            logs: [...state.logs, waitLog] as unknown as object[],
            result: {
              finalStatus: "waiting",
              summary: "Workflow paused awaiting explicit human approval of the proposed fix.",
              rootCauseRef: state.rootCause?.id,
              fixRef: state.proposedFix.id,
            },
          },
        });
        await hooks.emitWorkflow(state.workflowId);

        return {
          executionStatus: "waiting" as const,
          logs: [...state.logs, waitLog],
        };
      }

      const res = await runTrackedStage({
        state,
        sequence: 8,
        taskDescription: "Executing approved fix and tests in isolated Docker sandbox",
        inputSummary: `fixId=${state.proposedFix.id}`,
        executor: async () => {
          const data = await testExecutionAgent.execute({
            fixId: state.proposedFix!.id,
            repositoryId: state.repositoryId,
          });
          return {
            data: { payload: data },
            outputSummary: `Started sandbox test execution (${data.id}).`,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Test Execution"],
          errors: [...state.errors, res.error],
        };
      }

      return {
        testExecution: res.data.payload,
        completedStages: [...state.completedStages, "Test Execution"],
      };
    },

    async finalVerificationNode(state: OrchestratorGraphState) {
      const res = await runTrackedStage({
        state,
        sequence: 9,
        taskDescription: "Evaluating root cause evidence and sandbox test execution results",
        inputSummary: `fixId=${state.proposedFix?.id ?? ""}`,
        executor: async () => {
          const verification = await verificationAgent.execute({
            rootCause: state.rootCause,
            hasProposedFix: Boolean(state.proposedFix),
            fixApproved: state.proposedFix?.approval.status === "approved",
            testExecution: state.testExecution,
          });
          return {
            data: { payload: verification },
            outputSummary: verification.summary,
          };
        },
      });

      if (!res.ok) {
        return {
          executionStatus: res.status,
          failedStages: [...state.failedStages, "Final Verification"],
          errors: [...state.errors, res.error],
        };
      }

      const verification = res.data.payload;
      const finalResult = {
        finalStatus: "completed" as const,
        summary: verification.summary,
        rootCauseRef: state.rootCause?.id,
        fixRef: state.proposedFix?.id,
        testExecutionRef: state.testExecution?.id,
        verificationResult: verification.summary,
        verified: verification.verified,
        unresolvedIssues: verification.unresolvedIssues,
      };

      const completedAt = new Date();
      const wf = await prisma.workflow.findUnique({ where: { id: state.workflowId } });
      const durationMs = wf ? completedAt.getTime() - wf.startedAt.getTime() : 0;

      await prisma.workflow.update({
        where: { id: state.workflowId },
        data: {
          status: "completed",
          progress: 100,
          currentStage: "Final Verification",
          completedAt,
          durationMs,
          result: finalResult as object,
        },
      });
      await hooks.emitWorkflow(state.workflowId);

      return {
        verificationResult: verification,
        executionStatus: "completed" as const,
        finalResult,
        completedStages: [...state.completedStages, "Final Verification"],
      };
    },
  };
}
