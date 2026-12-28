import type { WorkflowStageStatus, WorkflowStatus } from "@repomate/shared";

const VALID_WORKFLOW_TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  pending: ["running", "cancelled", "failed"],
  running: ["waiting", "completed", "failed", "cancelled"],
  waiting: ["running", "completed", "failed", "cancelled"],
  completed: [],
  failed: [],
  cancelled: [],
};

const VALID_STAGE_TRANSITIONS: Record<WorkflowStageStatus, WorkflowStageStatus[]> = {
  pending: ["running", "skipped", "cancelled", "failed"],
  running: ["waiting", "completed", "failed", "cancelled"],
  waiting: ["running", "completed", "failed", "cancelled", "skipped"],
  completed: [],
  failed: ["running"],
  skipped: [],
  cancelled: [],
};

export function canTransitionWorkflow(from: WorkflowStatus, to: WorkflowStatus): boolean {
  return VALID_WORKFLOW_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canTransitionStage(from: WorkflowStageStatus, to: WorkflowStageStatus): boolean {
  return VALID_STAGE_TRANSITIONS[from]?.includes(to) ?? false;
}

export function calculateWorkflowProgress(
  stages: Array<{ status: WorkflowStageStatus }>
): number {
  if (stages.length === 0) return 0;
  const completedOrSkipped = stages.filter(
    (s) => s.status === "completed" || s.status === "skipped"
  ).length;
  return Math.round((completedOrSkipped / stages.length) * 100);
}
