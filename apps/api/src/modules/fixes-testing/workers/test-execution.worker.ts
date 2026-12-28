import { testExecutionService } from "../test-execution/test-execution.service";

export class TestExecutionWorker {
  public async enqueueTestExecution(params: {
    fixId: string;
    suiteId?: string;
    repositoryId?: string;
  }) {
    return testExecutionService.startExecution(params);
  }
}

export const testExecutionWorker = new TestExecutionWorker();
