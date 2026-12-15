import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { clearAuthTokens } from '../../core/authTokens';
import { fetchSession } from './fetchSession';

import type { Session } from '#shared';

const stubFetch = (response: () => Response): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>(() => Promise.resolve(response()));
  vi.stubGlobal('fetch', mock);
  return mock;
};

describe('fetchSession', () => {
  beforeEach(() => {
    clearAuthTokens();
  });

  it('gets the session from our API with the signal', async () => {
    const mock = stubFetch(() => Response.json({ user: null }));
    const { signal } = new AbortController();

    await fetchSession(signal);

    expect(mock).toHaveBeenCalledWith(
      '/api/auth/session',
      expect.objectContaining({ method: 'GET', signal }),
    );
  });

  it.each<[string, Session]>([
    ['a signed-in user', { user: { email: 'ann@example.com' } }],
    ['a guest', { user: null }],
  ])('returns the answer for %s as is', async (_, session) => {
    stubFetch(() => Response.json(session));

    await expect(fetchSession()).resolves.toEqual(session);
  });

  it('rejects with ApiError when the server fails', async () => {
    stubFetch(() => Response.json({ error: 'boom' }, { status: 500 }));

    await expect(fetchSession()).rejects.toMatchObject({ name: 'ApiError', status: 500 });
  });
});
