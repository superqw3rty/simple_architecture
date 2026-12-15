import { ApiError } from '../../core/ApiError';
import { setAuthTokens } from '../../core/authTokens';
import { request } from '../../core/http';

import type { LoginResponse, User } from '#shared';

/**
 * Signs in by email: keeps the tokens inside the API layer and returns who signed in.
 * The server validates and normalizes the email.
 *
 * @throws ApiError: 400 for an invalid email (see isInvalidEmailError). The tokens stay as they were.
 */
export async function login(email: string, signal?: AbortSignal): Promise<User> {
  const { accessToken, refreshToken, user } = await request<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: { email },
    signal,
  });

  setAuthTokens({ accessToken, refreshToken });

  return user;
}

/** Tells an email the server did not accept (400) from any other failure of login. */
export function isInvalidEmailError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 400;
}
