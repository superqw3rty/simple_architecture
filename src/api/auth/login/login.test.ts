import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { ApiError } from '../../core/ApiError';
import { clearAuthTokens, getAuthTokens, setAuthTokens } from '../../core/authTokens';
import { isInvalidEmailError, login } from './login';

import type { LoginResponse } from '#shared';

const stubFetch = (response: () => Response): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>(() => Promise.resolve(response()));
  vi.stubGlobal('fetch', mock);
  return mock;
};

const RESPONSE: LoginResponse = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  user: { email: 'ann@example.com' },
};
const OLD = { accessToken: 'access-0', refreshToken: 'refresh-0' };

describe('login', () => {
  beforeEach(() => {
    clearAuthTokens();
  });

  it('posts the email to the login endpoint', async () => {
    const mock = stubFetch(() => Response.json(RESPONSE));

    await login('ann@example.com');

    expect(mock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'ann@example.com' }),
      }),
    );
  });

  it('saves the two tokens, without the user, and returns the user', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    stubFetch(() => Response.json(RESPONSE));

    await expect(login('ann@example.com')).resolves.toEqual({ email: 'ann@example.com' });

    expect(getAuthTokens()).toEqual({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    expect(String(setItem.mock.calls)).not.toContain('ann@example.com');
    setItem.mockRestore();
  });

  it.each([400, 500])('rejects on %i and leaves the tokens as they were', async (status) => {
    setAuthTokens(OLD);
    stubFetch(() => Response.json({ error: 'no' }, { status }));

    await expect(login('nope')).rejects.toMatchObject({ name: 'ApiError', status });

    expect(getAuthTokens()).toEqual(OLD);
  });
});

describe('isInvalidEmailError', () => {
  it('is true for the 400 the server sends for a bad email', () => {
    expect(isInvalidEmailError(new ApiError('bad email', 400))).toBe(true);
  });

  it.each([new ApiError('no', 401), new ApiError('offline', 0), new Error('boom'), null])(
    'is false for any other failure: %s',
    (error) => {
      expect(isInvalidEmailError(error)).toBe(false);
    },
  );
});
