import { apiRequest } from "./api";
import type { GeneratedTest, TestSuite } from "@/types";

export async function listGeneratedTests(fixId: string): Promise<GeneratedTest[]> {
  return apiRequest<GeneratedTest[]>("/fixes-testing/tests", {
    query: { fixId },
  });
}

export async function generateTests(
  fixId: string,
  _issueId: string,
  _repositoryId: string
): Promise<GeneratedTest[]> {
  return apiRequest<GeneratedTest[]>("/fixes-testing/tests/generate", {
    method: "POST",
    body: { fixId },
  });
}

export async function listTestSuites(repositoryId: string): Promise<TestSuite[]> {
  return apiRequest<TestSuite[]>("/fixes-testing/suites", {
    query: { repositoryId },
  });
}
