import { API_BASE_URL, apiRequest } from "./api";
import type { TestExecution } from "@/types";

export async function runTestExecution(
  repositoryId: string,
  fixId: string,
  suiteId: string,
  failedOnly = false
): Promise<TestExecution> {
  return apiRequest<TestExecution>("/fixes-testing/executions/run", {
    method: "POST",
    body: { repositoryId, fixId, suiteId, failedOnly },
  });
}

export async function listTestExecutions(fixId?: string): Promise<TestExecution[]> {
  try {
    return await apiRequest<TestExecution[]>("/fixes-testing/executions", {
      query: { fixId },
    });
  } catch {
    return [];
  }
}

export function subscribeToTestExecution(
  executionId: string,
  onUpdate: (execution: TestExecution) => void,
  onError?: (err: Event) => void
): () => void {
  if (typeof window === "undefined" || !API_BASE_URL) {
    return () => {};
  }

  const url = `${API_BASE_URL}/fixes-testing/executions/${encodeURIComponent(executionId)}/stream`;
  const source = new EventSource(url);

  source.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data) as TestExecution;
      onUpdate(data);
    } catch {
      // ignore malformed SSE payloads
    }
  };

  source.onerror = (err) => {
    onError?.(err);
    source.close();
  };

  return () => source.close();
}
