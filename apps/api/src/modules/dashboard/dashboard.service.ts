import { prisma } from "@repomate/database";
import type { DashboardOverview, DashboardStats } from "@repomate/shared";
import { agentRegistryService } from "../agents/services/agent-registry.service";
import { workflowMonitorService } from "../agents/services/workflow-monitor.service";

export class DashboardService {
  public async getStats(): Promise<DashboardStats> {
    const [
      totalRepositories,
      indexedRepositories,
      openIssues,
      totalInvestigations,
      generatedFixes,
      testsPassed,
      totalTestsExecuted,
    ] = await Promise.all([
      prisma.repository.count(),
      prisma.repository.count({ where: { status: "indexed" } }),
      prisma.gitHubIssue.count({ where: { status: "open" } }),
      prisma.bugInvestigation.count(),
      prisma.proposedFix.count(),
      prisma.testExecution.count({ where: { status: { in: ["completed", "passed"] }, failedTests: 0 } }),
      prisma.testExecution.count(),
    ]);

    return {
      totalRepositories,
      indexedRepositories,
      openIssues,
      totalInvestigations,
      generatedFixes,
      testsPassed,
      totalTestsExecuted,
    };
  }

  public async getOverview(): Promise<DashboardOverview> {
    await agentRegistryService.ensureAgentsRegistered();

    const [
      stats,
      repos,
      issues,
      investigations,
      fixes,
      executions,
      orchestrator,
      agents,
    ] = await Promise.all([
      this.getStats(),
      prisma.repository.findMany({
        orderBy: { updatedAt: "desc" },
        take: 6,
        select: {
          id: true,
          name: true,
          fullName: true,
          primaryLanguage: true,
          status: true,
          totalFiles: true,
          lastIndexedAt: true,
        },
      }),
      prisma.gitHubIssue.findMany({
        orderBy: { githubUpdatedAt: "desc" },
        take: 5,
        include: { repository: { select: { fullName: true } } },
      }),
      prisma.bugInvestigation.findMany({
        orderBy: { startedAt: "desc" },
        take: 5,
        include: {
          issue: { select: { title: true } },
          repository: { select: { fullName: true } },
        },
      }),
      prisma.proposedFix.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { _count: { select: { files: true } } },
      }),
      prisma.testExecution.findMany({
        orderBy: { startedAt: "desc" },
        take: 5,
        select: {
          id: true,
          fixId: true,
          status: true,
          passedTests: true,
          failedTests: true,
          totalTests: true,
          durationMs: true,
          startedAt: true,
        },
      }),
      workflowMonitorService.getOrchestratorStatus(),
      agentRegistryService.listAgents(),
    ]);

    return {
      stats,
      repositories: repos.map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.fullName,
        owner: r.fullName.includes("/") ? r.fullName.split("/")[0] : "local",
        primaryLanguage: r.primaryLanguage,
        status: r.status,
        totalFiles: r.totalFiles,
        lastIndexedAt: r.lastIndexedAt ? r.lastIndexedAt.toISOString() : null,
      })),
      recentIssues: issues.map((i) => ({
        id: i.id,
        number: i.number,
        title: i.title,
        repositoryId: i.repositoryId,
        repositoryName: i.repository.fullName,
        priority: i.priority,
        status: i.status,
        investigationStatus: i.investigationStatus,
        updatedAt: i.githubUpdatedAt.toISOString(),
      })),
      recentInvestigations: investigations.map((inv) => ({
        id: inv.id,
        issueId: inv.issueId,
        issueTitle: inv.issue.title,
        repositoryName: inv.repository.fullName,
        status: inv.status,
        progress: inv.progress,
        startedAt: inv.startedAt.toISOString(),
      })),
      recentFixes: fixes.map((f) => ({
        id: f.id,
        title: f.title,
        issueId: f.issueId,
        repositoryId: f.repositoryId,
        status: f.status,
        approvalStatus: f.approvalStatus,
        confidenceLevel: f.confidenceLevel,
        filesCount: f._count.files,
        createdAt: f.createdAt.toISOString(),
      })),
      recentExecutions: executions.map((e) => ({
        id: e.id,
        fixId: e.fixId,
        status: e.status,
        passedTests: e.passedTests,
        failedTests: e.failedTests,
        totalTests: e.totalTests,
        durationMs: e.durationMs,
        startedAt: e.startedAt.toISOString(),
      })),
      orchestrator,
      agentsSummary: {
        totalAgents: agents.length,
        workingAgents: agents.filter((a) => a.status === "working").length,
        idleAgents: agents.filter((a) => a.status === "idle").length,
      },
      generatedAt: new Date().toISOString(),
    };
  }
}

export const dashboardService = new DashboardService();
