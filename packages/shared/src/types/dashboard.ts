import type { OrchestratorStatus } from "./agents";

export interface DashboardStats {
  totalRepositories: number;
  indexedRepositories: number;
  openIssues: number;
  totalInvestigations: number;
  generatedFixes: number;
  testsPassed: number;
  totalTestsExecuted: number;
}

export interface DashboardRepositoryItem {
  id: string;
  name: string;
  fullName: string;
  owner: string;
  primaryLanguage: string;
  status: string;
  totalFiles: number;
  lastIndexedAt: string | null;
}

export interface DashboardIssueItem {
  id: string;
  number: number;
  title: string;
  repositoryId: string;
  repositoryName: string;
  priority: string;
  status: string;
  investigationStatus: string;
  updatedAt: string;
}

export interface DashboardInvestigationItem {
  id: string;
  issueId: string;
  issueTitle: string;
  repositoryName: string;
  status: string;
  progress: number;
  startedAt: string;
}

export interface DashboardFixItem {
  id: string;
  title: string;
  issueId: string;
  repositoryId: string;
  status: string;
  approvalStatus: string;
  confidenceLevel: number;
  filesCount: number;
  createdAt: string;
}

export interface DashboardExecutionItem {
  id: string;
  fixId: string;
  status: string;
  passedTests: number;
  failedTests: number;
  totalTests: number;
  durationMs: number;
  startedAt: string;
}

export interface DashboardOverview {
  stats: DashboardStats;
  repositories: DashboardRepositoryItem[];
  recentIssues: DashboardIssueItem[];
  recentInvestigations: DashboardInvestigationItem[];
  recentFixes: DashboardFixItem[];
  recentExecutions: DashboardExecutionItem[];
  orchestrator: OrchestratorStatus;
  agentsSummary: {
    totalAgents: number;
    workingAgents: number;
    idleAgents: number;
  };
  generatedAt: string;
}
