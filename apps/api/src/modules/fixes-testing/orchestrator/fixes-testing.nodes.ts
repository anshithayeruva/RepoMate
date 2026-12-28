import { prisma } from "@repomate/database";
import { fixService } from "../fix-generation/fix.service";
import { testExecutionService } from "../test-execution/test-execution.service";
import { testGenerationService } from "../test-generation/test-generation.service";
import type { FixesTestingGraphState } from "./fixes-testing.state";

export const fixesTestingNodes = {
  async investigationRetrievalNode(state: FixesTestingGraphState) {
    const inv = await prisma.bugInvestigation.findUnique({
      where: { id: state.investigationId },
    });
    if (!inv) {
      return {
        currentStage: "investigation_retrieval" as const,
        errorMessage: `Investigation "${state.investigationId}" not found`,
      };
    }
    return {
      repositoryId: inv.repositoryId,
      issueId: inv.issueId,
      currentStage: "repository_context_retrieval" as const,
      progress: 15,
    };
  },

  async fixGenerationNode(state: FixesTestingGraphState) {
    if (state.errorMessage) return {};
    const fix = await fixService.generateFixForInvestigation(state.investigationId);
    return {
      proposedFix: fix,
      currentStage: "human_review" as const,
      progress: 45,
      awaitingHumanApproval: fix.approval.status === "pending",
    };
  },

  async testGenerationNode(state: FixesTestingGraphState) {
    if (state.errorMessage || !state.proposedFix) return {};
    const tests = await testGenerationService.generateTestsForFix(state.proposedFix.id);
    return {
      generatedTests: tests,
      currentStage: "human_test_approval" as const,
      progress: 70,
      awaitingHumanApproval: true,
    };
  },

  async isolatedTestExecutionNode(state: FixesTestingGraphState) {
    if (state.errorMessage || !state.proposedFix) return {};
    if (state.proposedFix.approval.status !== "approved") {
      return {
        awaitingHumanApproval: true,
        currentStage: "human_review" as const,
      };
    }

    const execution = await testExecutionService.startExecution({
      fixId: state.proposedFix.id,
      repositoryId: state.repositoryId,
    });
    return {
      execution,
      currentStage: "final_verification_report" as const,
      progress: 100,
    };
  },
};
