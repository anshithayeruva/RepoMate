import crypto from "crypto";
import type { WorkflowLog } from "@repomate/shared";

export function createWorkflowLog(params: {
  agentId: string;
  agentName: string;
  stageName: string;
  level: WorkflowLog["level"];
  message: string;
}): WorkflowLog {
  return {
    id: `wlog-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    agentId: params.agentId,
    agentName: params.agentName,
    stageName: params.stageName,
    level: params.level,
    message: params.message,
  };
}
