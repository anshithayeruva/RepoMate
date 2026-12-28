import { prisma } from "@repomate/database";
import type { Agent, AgentStatus } from "@repomate/shared";
import { NotFoundError } from "../../../utils/errors";

export interface AgentSeedDefinition {
  id: string;
  name: string;
  type: string;
  description: string;
  responsibilities: string[];
}

export const SPECIALIZED_AGENTS: AgentSeedDefinition[] = [
  {
    id: "repository-agent",
    name: "Repository Agent",
    type: "repository",
    description: "Retrieves repository metadata, indexed source files, code structure, and semantic context.",
    responsibilities: [
      "Retrieve repository metadata from Module 1",
      "Fetch indexed file tree and code structure",
      "Provide relevant symbols and context to downstream agents",
    ],
  },
  {
    id: "code-analysis-agent",
    name: "Code Analysis Agent",
    type: "code_analysis",
    description: "Analyzes relevant source code, important functions/classes, and dependency relationships.",
    responsibilities: [
      "Run semantic code search across indexed chunks",
      "Identify key functions, classes, and call sites",
      "Inspect dependency relationships",
    ],
  },
  {
    id: "bug-investigation-agent",
    name: "Bug Investigation Agent",
    type: "bug_investigation",
    description: "Retrieves GitHub issue details, comments, and produces structured bug investigation context.",
    responsibilities: [
      "Retrieve GitHub issue metadata and comments",
      "Extract reported symptoms and error logs",
      "Correlate issue context with repository files",
    ],
  },
  {
    id: "root-cause-agent",
    name: "Root Cause Agent",
    type: "root_cause",
    description: "Identifies likely root causes with verified source code evidence and confidence scoring.",
    responsibilities: [
      "Analyze investigation results and code evidence",
      "Distinguish verified evidence from hypotheses",
      "Explain failure mechanism and triggering conditions",
    ],
  },
  {
    id: "impact-analysis-agent",
    name: "Impact Analysis Agent",
    type: "impact_analysis",
    description: "Traverses the dependency graph to detect directly and indirectly affected files and modules.",
    responsibilities: [
      "Traverse reverse dependencies from Module 1 graph",
      "Group affected files into logical modules",
      "Calculate High, Medium, or Low potential impact",
    ],
  },
  {
    id: "fix-generation-agent",
    name: "Fix Generation Agent",
    type: "fix_generation",
    description: "Generates minimal, validated code fix proposals without auto-applying changes.",
    responsibilities: [
      "Generate targeted patches from root cause context",
      "Validate patch safety and target file existence",
      "Compute unified before-and-after diffs",
    ],
  },
  {
    id: "test-generation-agent",
    name: "Test Generation Agent",
    type: "test_generation",
    description: "Generates unit, regression, and edge-case tests matching the repository's test framework.",
    responsibilities: [
      "Detect existing framework (Vitest, Jest, Mocha, node:test)",
      "Generate regression and edge-case test proposals",
      "Validate generated test syntax",
    ],
  },
  {
    id: "test-execution-agent",
    name: "Test Execution Agent",
    type: "test_execution",
    description: "Executes approved test proposals inside isolated Docker sandbox containers.",
    responsibilities: [
      "Respect fix and test approval boundaries",
      "Run tests inside isolated Docker containers",
      "Capture actual stdout, stderr, and test results",
    ],
  },
  {
    id: "verification-agent",
    name: "Verification Agent",
    type: "verification",
    description: "Evaluates whether proposed fixes address the root cause based on evidence and test outcomes.",
    responsibilities: [
      "Verify root cause evidence completeness",
      "Evaluate actual sandbox test execution results",
      "Identify unresolved issues in final verification report",
    ],
  },
];

function mapDbAgentToDto(row: {
  id: string;
  name: string;
  type: string;
  description: string;
  responsibilities: unknown;
  status: string;
  isEnabled: boolean;
  currentTask: string | null;
  currentWorkflowId: string | null;
  assignedStage: string | null;
  completedTaskCount: number;
  failedTaskCount: number;
  avgDurationMs: number | null;
  lastExecutionAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): Agent {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    description: row.description,
    responsibilities: Array.isArray(row.responsibilities)
      ? (row.responsibilities as string[])
      : [],
    status: row.status as AgentStatus,
    isEnabled: row.isEnabled,
    currentTask: row.currentTask ?? undefined,
    currentWorkflowId: row.currentWorkflowId ?? undefined,
    assignedStage: row.assignedStage ?? undefined,
    completedTaskCount: row.completedTaskCount,
    failedTaskCount: row.failedTaskCount,
    avgDurationMs: row.avgDurationMs ?? undefined,
    lastExecutionAt: row.lastExecutionAt ? row.lastExecutionAt.toISOString() : undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class AgentRegistryService {
  private seeded = false;

  public async ensureAgentsRegistered(): Promise<void> {
    if (this.seeded) return;
    for (const def of SPECIALIZED_AGENTS) {
      await prisma.agent.upsert({
        where: { id: def.id },
        update: {
          name: def.name,
          type: def.type,
          description: def.description,
          responsibilities: def.responsibilities,
        },
        create: {
          id: def.id,
          name: def.name,
          type: def.type,
          description: def.description,
          responsibilities: def.responsibilities,
          status: "idle",
          isEnabled: true,
        },
      });
    }
    this.seeded = true;
  }

  public async listAgents(): Promise<Agent[]> {
    await this.ensureAgentsRegistered();
    const rows = await prisma.agent.findMany({
      orderBy: { createdAt: "asc" },
    });
    return rows.map(mapDbAgentToDto);
  }

  public async getAgentById(agentId: string): Promise<Agent> {
    await this.ensureAgentsRegistered();
    const row = await prisma.agent.findUnique({ where: { id: agentId } });
    if (!row) {
      throw new NotFoundError(`Agent "${agentId}" not found`);
    }
    return mapDbAgentToDto(row);
  }

  public async setAgentEnabled(agentId: string, isEnabled: boolean): Promise<Agent> {
    await this.getAgentById(agentId);
    const updated = await prisma.agent.update({
      where: { id: agentId },
      data: {
        isEnabled,
        status: isEnabled ? "idle" : "disabled",
      },
    });
    return mapDbAgentToDto(updated);
  }

  public async updateAgentStatus(params: {
    agentId: string;
    status: AgentStatus;
    currentTask?: string | null;
    currentWorkflowId?: string | null;
    assignedStage?: string | null;
    durationMs?: number;
    incrementCompleted?: boolean;
    incrementFailed?: boolean;
  }): Promise<void> {
    await this.ensureAgentsRegistered();
    const existing = await prisma.agent.findUnique({ where: { id: params.agentId } });
    if (!existing) return;

    const completedCount = existing.completedTaskCount + (params.incrementCompleted ? 1 : 0);
    const failedCount = existing.failedTaskCount + (params.incrementFailed ? 1 : 0);

    let nextAvg = existing.avgDurationMs;
    if (params.durationMs !== undefined && params.incrementCompleted) {
      nextAvg = existing.avgDurationMs
        ? Math.round((existing.avgDurationMs * existing.completedTaskCount + params.durationMs) / Math.max(1, completedCount))
        : params.durationMs;
    }

    await prisma.agent.update({
      where: { id: params.agentId },
      data: {
        status: existing.isEnabled ? params.status : "disabled",
        currentTask: params.currentTask !== undefined ? params.currentTask : existing.currentTask,
        currentWorkflowId:
          params.currentWorkflowId !== undefined
            ? params.currentWorkflowId
            : existing.currentWorkflowId,
        assignedStage:
          params.assignedStage !== undefined ? params.assignedStage : existing.assignedStage,
        completedTaskCount: completedCount,
        failedTaskCount: failedCount,
        avgDurationMs: nextAvg,
        lastExecutionAt: params.incrementCompleted || params.incrementFailed ? new Date() : existing.lastExecutionAt,
      },
    });
  }
}

export const agentRegistryService = new AgentRegistryService();
