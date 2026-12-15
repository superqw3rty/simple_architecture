import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../ApiError';
import { createQueryClient, queryClient, SESSION_KEY, shouldRetry } from './queryClient';

/** Runs a query that fails with this status, on a client that already knows the session. */
async function failQuery(queryKey: readonly string[], status: number): Promise<QueryClient> {
  const client = createQueryClient();
  client.setQueryData(SESSION_KEY, { user: { email: 'ann@example.com' } });
  vi.spyOn(client, 'invalidateQueries');

  await client
    .fetchQuery({
      queryKey,
      queryFn: () => Promise.reject(new ApiError('x', status)),
      retry: false,
      staleTime: 0,
    })
    .catch(() => undefined);

  return client;
}

describe('a failed query', () => {
  it('makes the session stale after a 401', async () => {
    const client = await failQuery(['favorites', 'list'], 401);

    expect(client.getQueryState(SESSION_KEY)?.isInvalidated).toBe(true);
  });

  it.each([400, 403, 500, 0])('leaves the session alone after a %i', async (status) => {
    const client = await failQuery(['favorites', 'list'], status);

    expect(client.invalidateQueries).not.toHaveBeenCalled();
  });

  it('does not ask for the session again when the session itself got the 401', async () => {
    // Otherwise: 401, invalidate, fetch again, 401, and so on.
    const client = await failQuery(SESSION_KEY, 401);

    expect(client.invalidateQueries).not.toHaveBeenCalled();
  });
});

describe('queryClient', () => {
  it('is a single QueryClient with the app-wide defaults', () => {
    expect(queryClient).toBeInstanceOf(QueryClient);
    expect(queryClient.getDefaultOptions().queries).toMatchObject({
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    });
  });

  it('is not rebuilt: createQueryClient makes a separate client', () => {
    expect(createQueryClient()).not.toBe(queryClient);
  });
});

describe('shouldRetry', () => {
  it('retries network and server failures up to two times', () => {
    const network = new ApiError('Network error', 0);
    const server = new ApiError('Server error', 503);

    expect(shouldRetry(0, network)).toBe(true);
    expect(shouldRetry(1, server)).toBe(true);
    expect(shouldRetry(2, server)).toBe(false);
  });

  it('never retries a client error', () => {
    expect(shouldRetry(0, new ApiError('Not found', 404))).toBe(false);
    expect(shouldRetry(0, new ApiError('Too many requests', 429))).toBe(false);
  });

  it('retries unknown errors like network ones', () => {
    expect(shouldRetry(0, new Error('boom'))).toBe(true);
  });
});
