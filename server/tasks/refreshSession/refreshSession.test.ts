import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRefreshTokens } from '#server/entities/refreshTokens/index.ts';
import { UnauthorizedError } from '#server/error.ts';
import { verifyAccessToken } from '#server/token/index.ts';
import { issueTokens } from '../issueTokens/index.ts';
import { refreshSession } from './refreshSession.ts';

const EMAIL = 'alice@mail.com';
const SIX_DAYS_MS = 6 * 24 * 60 * 60 * 1000;

describe('refreshSession', () => {
  beforeEach(() => {
    resetRefreshTokens();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives a new pair that can be refreshed again', async () => {
    const first = await issueTokens(EMAIL);
    const second = await refreshSession(first.refreshToken);

    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(await verifyAccessToken(second.accessToken)).toBe(EMAIL);
    await expect(refreshSession(second.refreshToken)).resolves.toBeDefined();
  });

  it('takes a refresh token only once', async () => {
    const { refreshToken } = await issueTokens(EMAIL);
    await refreshSession(refreshToken);

    await expect(refreshSession(refreshToken)).rejects.toThrow(UnauthorizedError);
  });

  it('lets only one of two requests at once through', async () => {
    const { refreshToken } = await issueTokens(EMAIL);

    const results = await Promise.allSettled([
      refreshSession(refreshToken),
      refreshSession(refreshToken),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('rejects an access token and junk', async () => {
    const { accessToken } = await issueTokens(EMAIL);

    await expect(refreshSession(accessToken)).rejects.toThrow(UnauthorizedError);
    await expect(refreshSession('garbage')).rejects.toThrow(UnauthorizedError);
  });

  it('rejects an expired refresh token', async () => {
    const { refreshToken } = await issueTokens(EMAIL);

    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + SIX_DAYS_MS);

    await expect(refreshSession(refreshToken)).rejects.toThrow(UnauthorizedError);
  });
});
