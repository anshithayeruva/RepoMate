export type AgentStatus = "idle" | "working" | "completed" | "failed" | "disabled";

export interface Agent {
  id: string;
  name: string;
  description: string;
  responsibilities: string[];
  status: AgentStatus;
  currentTask?: string;
  currentWorkflowId?: string;
  assignedStage?: string;
  completedTaskCount: number;
  failedTaskCount: number;
  avgDurationMs?: number;
  lastExecutionAt?: string;
}

export interface AgentExecution {
  id: string;
  agentId: string;
  workflowId: string;
  taskDescription: string;
  assignedStage: string;
  status: AgentStatus;
  progress?: number;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  inputSummary?: Record<string, unknown>;
  outputSummary?: Record<string, unknown>;
  errorDetails?: {
    message: string;
    failedStage: string;
    timestamp: string;
    details?: string;
  };
}

export interface AgentActivity {
  id: string;
  agentId: string;
  agentName: string;
  activityType: string;
  message: string;
  workflowId?: string;
  status: AgentStatus;
  timestamp: string;
}

export type OrchestratorHealth = "online" | "busy" | "degraded" | "offline";

export interface OrchestratorStatus {
  status: OrchestratorHealth;
  totalWorkflows: number;
  activeWorkflows: number;
  completedWorkflows: number;
  failedWorkflows: number;
  activeWorkflowId?: string;
  updatedAt: string;
}

export type WorkflowStatus =
  | "pending"
  | "running"
  | "waiting"
  | "completed"
  | "failed"
  | "cancelled";

export type WorkflowStageStatus =
  | "pending"
  | "running"
  | "waiting"
  | "completed"
  | "failed"
  | "cancelled";

export interface WorkflowStage {
  id: string;
  order: number;
  name: string;
  status: WorkflowStageStatus;
  assignedAgentId: string;
  assignedAgentName: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  inputSummary?: string;
  outputSummary?: string;
  errorMessage?: string;
}

export interface WorkflowLog {
  id: string;
  timestamp: string;
  agentId: string;
  agentName: string;
  stageName: string;
  level: "info" | "warn" | "error" | "success";
  message: string;
}

export interface WorkflowResult {
  finalStatus: WorkflowStatus;
  summary: string;
  rootCauseRef?: string;
  fixRef?: string;
  testExecutionRef?: string;
  verificationResult?: string;
}

export interface Workflow {
  id: string;
  repositoryId: string;
  repositoryName: string;
  investigationRef: string;
  status: WorkflowStatus;
  currentStage: string;
  progress: number;
  assignedAgentIds: string[];
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  stages: WorkflowStage[];
  logs: WorkflowLog[];
  result?: WorkflowResult;
}

export type WorkflowExecution = Workflow;
