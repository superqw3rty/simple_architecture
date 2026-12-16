import { clearAuthTokens, getAuthTokens } from '../../core/authTokens';
import { request } from '../../core/http';

import type { LogoutRequest, LogoutResponse } from '#shared';

/**
 * Signs out: revokes the refresh token on the server and forgets the pair.
 * The pair is forgotten even when the request fails: the user asked to leave.
 *
 * @throws ApiError on a network or server failure.
 */
export async function logout(signal?: AbortSignal): Promise<void> {
  const tokens = getAuthTokens();

  if (!tokens) {
    return;
  }

  const body: LogoutRequest = { refreshToken: tokens.refreshToken };

  try {
    await request<LogoutResponse>('/api/auth/logout', { method: 'POST', body, signal });
  } finally {
    clearAuthTokens();
  }
}
