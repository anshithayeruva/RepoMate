import { apiRequest, isMockMode } from "./api";
import { MOCK_GENERATED_TESTS, MOCK_TEST_SUITES } from "./fixes-testing.mock";
import type { GeneratedTest, TestSuite } from "@/types";

export async function listGeneratedTests(fixId: string): Promise<GeneratedTest[]> {
  if (isMockMode()) {
    return MOCK_GENERATED_TESTS.filter((t) => t.fixId === fixId || fixId === "fix-104-v1");
  }

  try {
    return await apiRequest<GeneratedTest[]>("/fixes-testing/tests", {
      query: { fixId },
    });
  } catch {
    return MOCK_GENERATED_TESTS;
  }
}

export async function generateTests(
  fixId: string,
  issueId: string,
  repositoryId: string
): Promise<GeneratedTest[]> {
  if (isMockMode()) {
    return MOCK_GENERATED_TESTS;
  }

  try {
    return await apiRequest<GeneratedTest[]>("/fixes-testing/tests/generate", {
      method: "POST",
      body: { fixId, issueId, repositoryId },
    });
  } catch {
    return MOCK_GENERATED_TESTS;
  }
}

export async function listTestSuites(repositoryId: string): Promise<TestSuite[]> {
  if (isMockMode()) {
    return MOCK_TEST_SUITES;
  }

  try {
    return await apiRequest<TestSuite[]>("/fixes-testing/suites", {
      query: { repositoryId },
    });
  } catch {
    return MOCK_TEST_SUITES;
  }
}
