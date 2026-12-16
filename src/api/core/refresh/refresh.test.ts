import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { ApiError } from '../ApiError';
import { clearAuthTokens, getAuthTokens, setAuthTokens } from '../authTokens';
import { refreshTokens } from './refresh';

import type { TokenPair } from '#shared';

const PAIR: TokenPair = { accessToken: 'access-1', refreshToken: 'refresh-1' };
const NEXT: TokenPair = { accessToken: 'access-2', refreshToken: 'refresh-2' };
const OTHER: TokenPair = { accessToken: 'access-3', refreshToken: 'refresh-3' };

type Send = Parameters<typeof refreshTokens>[0];
type SendMock = Mock<(url: string, config: object) => Promise<unknown>>;

const sendMock = (impl: () => Promise<unknown>): SendMock => vi.fn(impl);
const run = (send: SendMock): Promise<void> => refreshTokens(send as unknown as Send);
const succeeds = (): SendMock => sendMock(() => Promise.resolve(NEXT));
const fails = (error: Error): SendMock => sendMock(() => Promise.reject(error));

/** A request that stays in flight until the test settles it. */
function pending(): {
  send: SendMock;
  resolve: (pair: TokenPair) => void;
  reject: (error: Error) => void;
} {
  let resolve!: (pair: TokenPair) => void;
  let reject!: (error: Error) => void;
  const response = new Promise<TokenPair>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { send: sendMock(() => response), resolve, reject };
}

describe('refreshTokens', () => {
  beforeEach(() => {
    localStorage.clear();
    clearAuthTokens();
    setAuthTokens(PAIR);
  });

  it('exchanges the refresh token for a new pair, without a signal', async () => {
    const send = succeeds();

    await run(send);

    expect(send).toHaveBeenCalledTimes(1);
    // The exact config: a caller's signal must not cancel a refresh others wait for.
    expect(send.mock.calls[0]).toStrictEqual([
      '/api/auth/refresh',
      { method: 'POST', body: { refreshToken: 'refresh-1' } },
    ]);
    expect(getAuthTokens()).toEqual(NEXT);
  });

  it('sends nothing without tokens', async () => {
    clearAuthTokens();
    const send = succeeds();

    await expect(run(send)).resolves.toBeUndefined();

    expect(send).not.toHaveBeenCalled();
  });

  it('shares one request between callers', async () => {
    const { send, resolve } = pending();

    const calls = [run(send), run(send), run(send)];
    resolve(NEXT);
    await Promise.all(calls);

    expect(send).toHaveBeenCalledTimes(1);
    expect(calls[1]).toBe(calls[0]);
    expect(calls[2]).toBe(calls[0]);
  });

  it.each([
    ['success', succeeds],
    ['failure', (): SendMock => fails(new ApiError('x', 500))],
  ])('starts a new request after a %s', async (_, createSend) => {
    const send = createSend();

    await run(send);
    await run(send);

    expect(send).toHaveBeenCalledTimes(2);
  });

  it.each([400, 401])('clears the tokens when the server answers %i', async (status) => {
    await expect(run(fails(new ApiError('x', status)))).resolves.toBeUndefined();

    expect(getAuthTokens()).toBeNull();
  });

  it.each([
    ['a server error', new ApiError('x', 500)],
    ['a network error', new ApiError('x', 0)],
    ['an unexpected error', new TypeError('boom')],
  ])('keeps the tokens on %s', async (_, error) => {
    await expect(run(fails(error))).resolves.toBeUndefined();

    expect(getAuthTokens()).toEqual(PAIR);
  });

  it('does not sign the user back in after a logout during the request', async () => {
    const { send, resolve } = pending();

    const call = run(send);
    clearAuthTokens();
    resolve(NEXT);
    await call;

    expect(getAuthTokens()).toBeNull();
  });

  it('does not overwrite a pair that another tab saved during the request', async () => {
    const { send, resolve } = pending();

    const call = run(send);
    setAuthTokens(OTHER);
    resolve(NEXT);
    await call;

    expect(getAuthTokens()).toEqual(OTHER);
  });

  it('does not clear a pair that another tab saved when the old token is rejected', async () => {
    const { send, reject } = pending();

    const call = run(send);
    setAuthTokens(OTHER);
    reject(new ApiError('x', 401));
    await call;

    expect(getAuthTokens()).toEqual(OTHER);
  });
});
