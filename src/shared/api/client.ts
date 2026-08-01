import type { ProblemDetails, ValidationProblemDetails } from '../../types/domain';
import { getAccessToken } from '../../features/auth/token';

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api';

/**
 * Error thrown for every non-2xx API response, carrying the parsed
 * RFC 7807 problem document so the UI can render title/detail/traceId
 * and per-field validation errors.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails;

  constructor(status: number, problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }

  /** Per-field messages when the server returned a validation problem. */
  get fieldErrors(): Record<string, string[]> | undefined {
    return (this.problem as Partial<ValidationProblemDetails>).errors;
  }
}

async function parseProblem(response: Response): Promise<ProblemDetails> {
  try {
    return (await response.json()) as ProblemDetails;
  } catch {
    return {
      title: response.statusText || 'Request failed',
      status: response.status,
    };
  }
}

export async function apiFetch<T>(
  path: string,
  init?: Omit<RequestInit, 'body'> & { body?: unknown },
): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init?.body !== undefined) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });

  if (!response.ok) {
    throw new ApiError(response.status, await parseProblem(response));
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
