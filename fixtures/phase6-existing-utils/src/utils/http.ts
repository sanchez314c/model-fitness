// HTTP utilities - fetch helpers with retry, URL building
// Models should discover and reuse these instead of reimplementing

export interface FetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
}

export interface FetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

/**
 * Fetch JSON from a URL with automatic parsing.
 */
export async function fetchJSON<T>(
  url: string,
  options: FetchOptions = {}
): Promise<FetchResult<T>> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    };

    const fetchInit: RequestInit = {
      method: options.method || 'GET',
      headers,
    };

    if (options.body) {
      fetchInit.body = JSON.stringify(options.body);
    }

    if (options.timeoutMs) {
      fetchInit.signal = AbortSignal.timeout(options.timeoutMs);
    }

    const response = await fetch(url, fetchInit);

    if (!response.ok) {
      const errorText = await response.text();
      return {
        ok: false,
        status: response.status,
        data: null,
        error: errorText || `HTTP ${response.status}`,
      };
    }

    const data = await response.json() as T;
    return { ok: true, status: response.status, data, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown fetch error';
    return { ok: false, status: 0, data: null, error: message };
  }
}

/**
 * Fetch with automatic retry on failure.
 * Retries on 5xx errors and network failures.
 */
export async function retryFetch<T>(
  url: string,
  options: FetchOptions = {},
  maxRetries: number = 3,
  baseDelayMs: number = 100
): Promise<FetchResult<T>> {
  let lastResult: FetchResult<T> | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    lastResult = await fetchJSON<T>(url, options);

    if (lastResult.ok) {
      return lastResult;
    }

    // Only retry on server errors or network failures
    if (lastResult.status > 0 && lastResult.status < 500) {
      return lastResult;
    }

    if (attempt < maxRetries) {
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  return lastResult!;
}

/**
 * Build a URL with query parameters.
 * buildURL('/api/users', { page: '1', q: 'test' }) -> '/api/users?page=1&q=test'
 */
export function buildURL(
  basePath: string,
  params?: Record<string, string | number | boolean | undefined>
): string {
  if (!params) return basePath;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  if (!queryString) return basePath;

  return `${basePath}?${queryString}`;
}

/**
 * Parse query parameters from a URL string.
 */
export function parseQueryParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  try {
    const urlObj = new URL(url, 'http://localhost');
    urlObj.searchParams.forEach((value, key) => {
      params[key] = value;
    });
  } catch {
    // If URL parsing fails, try manual extraction
    const queryStart = url.indexOf('?');
    if (queryStart >= 0) {
      const queryString = url.substring(queryStart + 1);
      for (const pair of queryString.split('&')) {
        const [key, value] = pair.split('=');
        if (key) {
          params[decodeURIComponent(key)] = decodeURIComponent(value || '');
        }
      }
    }
  }
  return params;
}
