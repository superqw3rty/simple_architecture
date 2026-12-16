import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authQueries, logout as sendLogout, queryClient } from '@/api';

import { logout } from './logout';

vi.mock('@/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api')>()),
  logout: vi.fn(),
}));

const SIGNED_IN = { user: { email: 'alice@mail.com' } };
const SESSION_KEY = authQueries.session().queryKey;

describe('logout', () => {
  beforeEach(() => {
    queryClient.clear();
    vi.resetAllMocks();
    queryClient.setQueryData(SESSION_KEY, SIGNED_IN);
  });

  it('signs out and makes the session a guest', async () => {
    vi.mocked(sendLogout).mockResolvedValue();

    await logout();

    expect(sendLogout).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: null });
  });

  it('leaves even when the server cannot be reached, and does not reject', async () => {
    vi.mocked(sendLogout).mockRejectedValue(new Error('offline'));

    await expect(logout()).resolves.toBeUndefined();

    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: null });
  });

  // The tokens are cleared when the request ends: a refetch before that would still use them.
  it('keeps the session until the request is over', async () => {
    let finish: () => void = () => undefined;
    vi.mocked(sendLogout).mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );

    const task = logout();
    await Promise.resolve();
    expect(queryClient.getQueryData(SESSION_KEY)).toEqual(SIGNED_IN);

    finish();
    await task;
    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: null });
  });
});
