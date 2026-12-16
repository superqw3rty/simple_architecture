import { hashKey, QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError, isUnauthorizedError } from '../ApiError';

/** The key of the session query. Declared here because core must not import a resource. */
export const SESSION_KEY = ['auth', 'session'] as const;

/** Retries after the first failure. Total attempts = MAX_RETRIES + 1. */
const MAX_RETRIES = 2;

/**
 * A 4xx means the request itself is wrong: asking again gives the same answer.
 * Network failures (status 0) and 5xx are worth another try.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

/**
 * The QueryClient with the app-wide defaults. Per-query settings (staleTime, enabled)
 * live in the query factories next to the endpoints, e.g. showQueries.
 */
export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      // A 401 means we may not be signed in any more: ask who we are again.
      onError: (error, query): void => {
        // Not after the session query itself: it would fetch, fail and invalidate forever.
        if (isUnauthorizedError(error) && query.queryHash !== hashKey(SESSION_KEY)) {
          void client.invalidateQueries({ queryKey: SESSION_KEY });
        }
      },
    }),
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        // Search results do not change while the user switches tabs.
        refetchOnWindowFocus: false,
      },
    },
  });

  return client;
}

/**
 * The app's one query cache (D-56). QueryProvider hands it to React, and tasks import it
 * directly, like a store, to invalidate or update data after a change.
 * Tests that share it call `queryClient.clear()` in `beforeEach`.
 */
export const queryClient = createQueryClient();
