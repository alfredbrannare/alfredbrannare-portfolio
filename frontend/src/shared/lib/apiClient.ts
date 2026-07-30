const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, body: string) {
    super(`HTTP error! status: ${status}, body: ${body}`);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new ApiError(response.status, body);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const apiGet = <T>(path: string) => request<T>(path);

// CSRF, browser-only. The backend runs Spring Security's `csrf.spa()`, which
// hands out a BREACH-masked token and keeps the raw one in a cookie scoped to
// the API host. We can't read that cookie from this origin, and a token sent as
// X-XSRF-TOKEN is compared verbatim against the raw value -- so writes carry the
// masked token as the `_csrf` request parameter instead, which is the path that
// unmasks it before comparing.
let csrfToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

async function ensureCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  // Concurrent writes share one in-flight fetch rather than each starting their own.
  csrfRequest ??= apiGet<{ token: string }>('/api/csrf')
    .then(({ token }) => (csrfToken = token))
    .finally(() => {
      csrfRequest = null;
    });
  return csrfRequest;
}

function withCsrf(path: string, token: string): string {
  return `${path}${path.includes('?') ? '&' : '?'}_csrf=${encodeURIComponent(token)}`;
}

async function sendWithCsrf<T>(path: string, init: RequestInit): Promise<T> {
  const token = await ensureCsrfToken();
  try {
    return await request<T>(withCsrf(path, token), init);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 403) throw error;
    // Stale token (server restart, session rotation). Refresh and retry exactly once.
    if (csrfToken === token) csrfToken = null;
    return request<T>(withCsrf(path, await ensureCsrfToken()), init);
  }
}

export function apiSend<T>(
  method: 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  return sendWithCsrf<T>(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  return sendWithCsrf<T>(path, {
    method: 'POST',
    body: formData,
  });
}
