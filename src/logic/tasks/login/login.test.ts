import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authQueries, isInvalidEmailError, login as sendLogin, queryClient } from '@/api';

import { login } from '.';
import { LOGIN_ERROR } from './constants';

vi.mock('@/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api')>()),
  login: vi.fn(),
  isInvalidEmailError: vi.fn(),
}));

const USER = { email: 'alice@mail.com' };
const SESSION_KEY = authQueries.session().queryKey;

describe('login', () => {
  beforeEach(() => {
    queryClient.clear();
    vi.resetAllMocks();
    queryClient.setQueryData(SESSION_KEY, { user: null });
  });

  it('puts the user the server returned into the session', async () => {
    vi.mocked(sendLogin).mockResolvedValue(USER);

    await expect(login(USER.email)).resolves.toEqual({ error: null });

    expect(sendLogin).toHaveBeenCalledWith(USER.email);
    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: USER });
  });

  it('reports an email the server did not accept and stays a guest', async () => {
    vi.mocked(sendLogin).mockRejectedValue(new Error('400'));
    vi.mocked(isInvalidEmailError).mockReturnValue(true);

    await expect(login('nope')).resolves.toEqual({ error: LOGIN_ERROR.invalidEmail });

    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: null });
  });

  it('reports any other failure as failed and stays a guest', async () => {
    vi.mocked(sendLogin).mockRejectedValue(new Error('offline'));
    vi.mocked(isInvalidEmailError).mockReturnValue(false);

    await expect(login(USER.email)).resolves.toEqual({ error: LOGIN_ERROR.failed });

    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: null });
  });
});
