import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearAuthTokens, getAuthTokens, setAuthTokens } from '../authTokens';

import type { TokenPair } from '#shared';

const PAIR: TokenPair = { accessToken: 'access-1', refreshToken: 'refresh-1' };
const NEXT: TokenPair = { accessToken: 'access-2', refreshToken: 'refresh-2' };

type Answer = () => Promise<TokenPair>;
type Tab = (answer: (reject: (status: number) => never) => Promise<TokenPair>) => Promise<void>;

/** Another copy of the module: its own memory, the same localStorage and locks. */
async function openTab(): Promise<Tab> {
  vi.resetModules();
  const { refreshTokens } = await import('./refresh');
  const { ApiError } = await import('../ApiError');
  const reject = (status: number): never => {
    throw new ApiError('x', status);
  };

  return (answer) => {
    const send: Answer = () => answer(reject);
    return refreshTokens(send as unknown as Parameters<typeof refreshTokens>[0]);
  };
}

/** jsdom has no Web Locks. Like the real ones: one holder at a time, the rest wait in a queue. */
function stubLocks(): void {
  let last: Promise<unknown> = Promise.resolve();
  const request = (_name: string, callback: () => Promise<unknown>): Promise<unknown> => {
    const result = last.then(callback);
    last = result.catch(() => undefined);
    return result;
  };
  Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true });
}

const slowly = (pair: TokenPair): Promise<TokenPair> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(pair), 20);
  });

describe('refreshTokens in two tabs', () => {
  beforeEach(() => {
    localStorage.clear();
    setAuthTokens(PAIR);
    stubLocks();
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'locks');
  });

  it('keeps the user signed in when both start with the same token', async () => {
    const [first, second] = [await openTab(), await openTab()];
    const secondAnswer = vi.fn((reject: (status: number) => never) =>
      Promise.resolve().then(() => reject(401)),
    );

    // The server takes a refresh token once: the second use is refused, and faster.
    await Promise.all([first(() => slowly(NEXT)), second(secondAnswer)]);

    expect(getAuthTokens()).toEqual(NEXT);
    expect(secondAnswer).not.toHaveBeenCalled();
  });

  it('lets the waiting tab try when the first one fails', async () => {
    const [first, second] = [await openTab(), await openTab()];

    await Promise.all([
      first((reject) => Promise.resolve().then(() => reject(500))),
      second(() => slowly(NEXT)),
    ]);

    expect(getAuthTokens()).toEqual(NEXT);
  });

  it('sends nothing after a logout while waiting', async () => {
    const [first, second] = [await openTab(), await openTab()];
    const secondAnswer = vi.fn(() => slowly(NEXT));

    const calls = [first(() => slowly(NEXT)), second(secondAnswer)];
    clearAuthTokens();
    await Promise.all(calls);

    expect(secondAnswer).not.toHaveBeenCalled();
    expect(getAuthTokens()).toBeNull();
  });
});
