import type { GeneratedTest } from "@repomate/shared";
import { testGenerationService } from "../../fixes-testing/test-generation/test-generation.service";

export class TestGenerationAgent {
  public readonly agentId = "test-generation-agent";

  public async execute(input: { fixId: string }): Promise<GeneratedTest[]> {
    const existing = await testGenerationService.listTestsByFixId(input.fixId);
    if (existing.length > 0) {
      return existing;
    }
    return testGenerationService.generateTestsForFix(input.fixId);
  }
}

export const testGenerationAgent = new TestGenerationAgent();
