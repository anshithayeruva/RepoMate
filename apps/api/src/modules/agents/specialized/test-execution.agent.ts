import type { TestExecution } from "@repomate/shared";
import { testExecutionService } from "../../fixes-testing/test-execution/test-execution.service";

export class TestExecutionAgent {
  public readonly agentId = "test-execution-agent";

  public async execute(input: {
    fixId: string;
    repositoryId: string;
  }): Promise<TestExecution> {
    return testExecutionService.startExecution({
      fixId: input.fixId,
      repositoryId: input.repositoryId,
    });
  }
}

export const testExecutionAgent = new TestExecutionAgent();
