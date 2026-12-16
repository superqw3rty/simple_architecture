import { beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';

import { ApiError } from '../ApiError';
import { clearAuthTokens, setAuthTokens } from '../authTokens';
import { queryClient, SESSION_KEY } from '../queryClient';
import { refreshTokens } from './refresh';

import type { TokenPair } from '#shared';

const PAIR: TokenPair = { accessToken: 'access-1', refreshToken: 'refresh-1' };
const NEXT: TokenPair = { accessToken: 'access-2', refreshToken: 'refresh-2' };

type Send = Parameters<typeof refreshTokens>[0];

const run = (answer: () => Promise<unknown>): Promise<void> =>
  refreshTokens(answer as unknown as Send);

const fails =
  (status: number): (() => Promise<never>) =>
  (): Promise<never> =>
    Promise.reject(new ApiError('x', status));

describe('refreshTokens and the session', () => {
  let invalidate: MockInstance<typeof queryClient.invalidateQueries>;

  beforeEach(() => {
    vi.restoreAllMocks();
    queryClient.clear();
    clearAuthTokens();
    setAuthTokens(PAIR);
    invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  });

  it.each([400, 401])('makes it stale when the server answers %i', async (status) => {
    await run(fails(status));

    expect(invalidate).toHaveBeenCalledWith({ queryKey: SESSION_KEY });
  });

  it('leaves it alone after a successful refresh', async () => {
    await run(() => Promise.resolve(NEXT));

    expect(invalidate).not.toHaveBeenCalled();
  });

  it.each([500, 0])('leaves it alone after a %i: the user is still signed in', async (status) => {
    await run(fails(status));

    expect(invalidate).not.toHaveBeenCalled();
  });

  it('leaves it alone when another tab has saved a new pair', async () => {
    await run(() => {
      setAuthTokens(NEXT);
      return Promise.reject(new ApiError('x', 401));
    });

    expect(invalidate).not.toHaveBeenCalled();
  });
});
