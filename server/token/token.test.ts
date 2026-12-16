import { sign } from 'hono/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_SECONDS } from './constants.ts';
import { JWT_SECRET } from './secret.ts';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from './token.ts';

const START = Date.parse('2026-01-01T00:00:00Z');
const EMAIL = 'alice@mail.com';
const EXP = START / 1000 + 60;

const passSeconds = (seconds: number): void => {
  vi.setSystemTime(START + seconds * 1000);
};

describe('server/token', () => {
  beforeEach(() => {
    // Only Date: signing is real async WebCrypto and needs no fake timers.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(START);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reads the email back from an access token', async () => {
    expect(await verifyAccessToken(await signAccessToken(EMAIL))).toBe(EMAIL);
  });

  it('reads the email and jti back from a refresh token', async () => {
    const token = await signRefreshToken(EMAIL, 'jti-1');

    expect(await verifyRefreshToken(token)).toEqual({ email: EMAIL, jti: 'jti-1' });
  });

  it('does not take a token of one type for the other', async () => {
    expect(await verifyAccessToken(await signRefreshToken(EMAIL, 'jti-1'))).toBeNull();
    expect(await verifyRefreshToken(await signAccessToken(EMAIL))).toBeNull();
  });

  it('rejects a token with a replaced payload', async () => {
    const [header, , signature] = (await signAccessToken(EMAIL)).split('.');
    const forged = Buffer.from(
      JSON.stringify({ sub: 'bob@mail.com', type: 'access', exp: EXP }),
    ).toString('base64url');

    expect(await verifyAccessToken(`${header}.${forged}.${signature}`)).toBeNull();
  });

  it.each([
    ['another secret', 'other-secret', 'HS256'],
    ['another algorithm', JWT_SECRET, 'HS512'],
  ] as const)('rejects a token signed with %s', async (_, secret, alg) => {
    const token = await sign({ sub: EMAIL, type: 'access', exp: EXP }, secret, alg);

    expect(await verifyAccessToken(token)).toBeNull();
  });

  it('rejects a signed token that lacks a claim', async () => {
    const noSub = await sign({ type: 'access', exp: EXP }, JWT_SECRET, 'HS256');
    const noJti = await sign({ sub: EMAIL, type: 'refresh', exp: EXP }, JWT_SECRET, 'HS256');

    expect(await verifyAccessToken(noSub)).toBeNull();
    expect(await verifyRefreshToken(noJti)).toBeNull();
  });

  it('expires the access token while the refresh token still works', async () => {
    const access = await signAccessToken(EMAIL);
    const refresh = await signRefreshToken(EMAIL, 'jti-1');

    passSeconds(ACCESS_TOKEN_TTL_SECONDS - 1);
    expect(await verifyAccessToken(access)).toBe(EMAIL);

    passSeconds(ACCESS_TOKEN_TTL_SECONDS + 1);
    expect(await verifyAccessToken(access)).toBeNull();
    expect(await verifyRefreshToken(refresh)).not.toBeNull();
  });

  it('expires the refresh token', async () => {
    const refresh = await signRefreshToken(EMAIL, 'jti-1');

    passSeconds(REFRESH_TOKEN_TTL_SECONDS + 1);

    expect(await verifyRefreshToken(refresh)).toBeNull();
  });

  it.each(['', 'garbage', 'a.b.c'])('rejects %o', async (token) => {
    expect(await verifyAccessToken(token)).toBeNull();
    expect(await verifyRefreshToken(token)).toBeNull();
  });
});
