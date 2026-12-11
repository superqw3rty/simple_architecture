import { ApiError, isAbortError } from '../ApiError';
import { getAuthTokens } from '../authTokens';
import { API_URL } from '../config';
import { refreshTokens } from '../refresh';

type QueryParams = Record<string, string | number | boolean | undefined>;

/** A 401 from these is the answer itself: a new access token would not change it. */
const NO_REFRESH_URLS = ['/api/auth/login', '/api/auth/refresh', '/api/auth/logout'];

export interface RequestConfig {
  method?: 'GET' | 'PUT' | 'DELETE' | 'POST';
  params?: QueryParams;
  /** Sent as JSON. Leave it out for a request without a body. */
  body?: unknown;
  signal?: AbortSignal;
}

/** Our endpoints pass a path ('/api/shows') and get API_URL in front; absolute URLs go as is. */
function buildUrl(url: string, params: QueryParams = {}): string {
  const base = url.startsWith('/') ? `${API_URL}${url}` : url;
  const search = new URLSearchParams();

  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) {
      search.set(name, String(value));
    }
  }
  const query = search.toString();
  return query ? `${base}?${query}` : base;
}

/** One exchange with the server. Any HTTP status is a response here, not an error. */
async function send(
  url: string,
  { method = 'GET', params, body, signal }: RequestConfig,
  accessToken: string | undefined,
): Promise<Response> {
  const hasBody = body !== undefined;
  const headers = {
    ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    ...(hasBody && { 'Content-Type': 'application/json' }),
  };

  try {
    return await fetch(buildUrl(url, params), {
      method,
      headers,
      body: hasBody ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError('Network error. Check your connection and try again.', 0, { cause: error });
  }
}

/**
 * True when the stored access token is no longer the rejected one, so a retry makes sense:
 * it was refreshed here or elsewhere, or the user is signed out and goes on as a guest.
 */
async function renewAccessToken(rejectedAccessToken: string): Promise<boolean> {
  if (getAuthTokens()?.accessToken === rejectedAccessToken) {
    await refreshTokens(request);
  }

  return getAuthTokens()?.accessToken !== rejectedAccessToken;
}

/**
 * The only way to the network: `fetch` is used in this file only.
 * Sends the access token to our API and, after a 401, refreshes it and tries once more.
 * Resolves with parsed JSON, rejects with ApiError. AbortError is rethrown untouched.
 */
export async function request<T>(url: string, config: RequestConfig = {}): Promise<T> {
  const accessToken = url.startsWith('/api/') ? getAuthTokens()?.accessToken : undefined;
  let response = await send(url, config, accessToken);
  const canRefresh = response.status === 401 && !NO_REFRESH_URLS.includes(url);

  if (canRefresh && accessToken) {
    const shouldRetry = await renewAccessToken(accessToken);

    if (shouldRetry) {
      response = await send(url, config, getAuthTokens()?.accessToken);
    }
  }

  if (!response.ok) {
    throw new ApiError(`Request failed with status ${response.status}.`, response.status);
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError('Server returned an unreadable response.', response.status, {
      cause: error,
    });
  }
}
