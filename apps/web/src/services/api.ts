/**
 * Backend API client configuration for RepoMate.
 *
 * Integration notes:
 * - Configure NEXT_PUBLIC_API_BASE_URL in apps/web/.env.local when the backend is ready.
 * - Set NEXT_PUBLIC_USE_MOCK_DATA=false to disable temporary mock responses.
 * - Do not hardcode or invent endpoint URLs here; add agreed paths in each service module.
 */

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");

export function isMockMode(): boolean {
  const flag = process.env.NEXT_PUBLIC_USE_MOCK_DATA;
  if (flag === "false" && API_BASE_URL.length > 0) {
    return false;
  }
  return true;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status = 500, code = "API_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiClientError(
      "API base URL is not configured. Set NEXT_PUBLIC_API_BASE_URL in .env.local.",
      503,
      "MISSING_API_BASE_URL"
    );
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url.toString(), {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const data = (await response.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      // ignore non-json error bodies
    }
    throw new ApiClientError(message, response.status, "HTTP_ERROR");
  }

  return (await response.json()) as T;
}

export function simulateLatency<T>(payload: T, ms = 180): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(payload), ms);
  });
}
