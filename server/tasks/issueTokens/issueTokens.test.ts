import { beforeEach, describe, expect, it } from 'vitest';
import { resetRefreshTokens, takeRefreshToken } from '#server/entities/refreshTokens/index.ts';
import { verifyAccessToken, verifyRefreshToken } from '#server/token/index.ts';
import { issueTokens } from './issueTokens.ts';

const EMAIL = 'alice@mail.com';

describe('issueTokens', () => {
  beforeEach(() => {
    resetRefreshTokens();
  });

  it('signs both tokens for the user', async () => {
    const pair = await issueTokens(EMAIL);

    expect(await verifyAccessToken(pair.accessToken)).toBe(EMAIL);
    expect(await verifyRefreshToken(pair.refreshToken)).toMatchObject({ email: EMAIL });
  });

  it('remembers the jti of every refresh token it gives out', async () => {
    const first = await verifyRefreshToken((await issueTokens(EMAIL)).refreshToken);
    const second = await verifyRefreshToken((await issueTokens(EMAIL)).refreshToken);

    expect(first?.jti).not.toBe(second?.jti);
    expect(takeRefreshToken(first?.jti ?? '')).toBe(EMAIL);
    expect(takeRefreshToken(second?.jti ?? '')).toBe(EMAIL);
  });
});
