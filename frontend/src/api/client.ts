import type { ApiErrorResponse } from '@messenger/shared';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let accessTokenGetter: () => string | null = () => null;
let tokenRefresher: () => Promise<string | null> = async () => null;
let refreshPromise: Promise<string | null> | null = null;

export function configureApiClient(
  getAccessToken: () => string | null,
  refreshAccessToken: () => Promise<string | null>,
): void {
  accessTokenGetter = getAccessToken;
  tokenRefresher = refreshAccessToken;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
  isRetry?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth, isRetry, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = accessTokenGetter();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE}/api${path}`, {
    ...rest,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (response.status === 401 && !skipAuth && !isRetry && !path.startsWith('/auth/')) {
    if (!refreshPromise) {
      refreshPromise = tokenRefresher().finally(() => {
        refreshPromise = null;
      });
    }
    const nextToken = await refreshPromise;
    if (nextToken) {
      return apiRequest<T>(path, { ...options, isRetry: true });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : undefined;

  if (!response.ok) {
    const errPayload = data as ApiErrorResponse | undefined;
    throw new ApiError(
      response.status,
      errPayload?.error?.code ?? 'REQUEST_FAILED',
      errPayload?.error?.message ?? `Request failed with status ${response.status}.`,
      errPayload?.error?.details,
    );
  }

  return data as T;
}
