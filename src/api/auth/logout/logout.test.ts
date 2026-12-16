import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { clearAuthTokens, getAuthTokens, setAuthTokens } from '../../core/authTokens';
import { logout } from './logout';

const stubFetch = (response: () => Promise<Response>): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>(response);
  vi.stubGlobal('fetch', mock);
  return mock;
};

const ok = (): Promise<Response> => Promise.resolve(Response.json({ ok: true }));

describe('logout', () => {
  beforeEach(() => {
    clearAuthTokens();
    setAuthTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
  });

  it('revokes the refresh token on the server and forgets the pair', async () => {
    const mock = stubFetch(ok);

    await logout();

    expect(mock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ refreshToken: 'refresh-1' }),
      }),
    );
    expect(getAuthTokens()).toBeNull();
  });

  it.each([
    [
      'the server fails',
      (): Promise<Response> => Promise.resolve(new Response(null, { status: 500 })),
    ],
    ['there is no network', (): Promise<Response> => Promise.reject(new TypeError('offline'))],
  ])('signs out even when %s, and rejects', async (_, answer) => {
    stubFetch(answer);

    await expect(logout()).rejects.toMatchObject({ name: 'ApiError' });

    expect(getAuthTokens()).toBeNull();
  });

  it('does not call the server without tokens', async () => {
    clearAuthTokens();
    const mock = stubFetch(ok);

    await expect(logout()).resolves.toBeUndefined();

    expect(mock).not.toHaveBeenCalled();
  });
});
