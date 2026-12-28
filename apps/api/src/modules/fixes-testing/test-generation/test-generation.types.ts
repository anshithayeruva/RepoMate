import type { GeneratedTest, TestCategory, TestSuite } from "@repomate/shared";

export interface LlmGeneratedTestsOutput {
  framework: string;
  tests: Array<{
    name: string;
    description: string;
    category: TestCategory;
    targetFile: string;
    filePath: string;
    expectedBehavior: string;
    code: string;
  }>;
}

export type { GeneratedTest, TestCategory, TestSuite };
