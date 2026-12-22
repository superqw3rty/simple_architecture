import { ApiError } from '../ApiError';
import { clearAuthTokens, getAuthTokens, setAuthTokens } from '../authTokens';
import { queryClient, SESSION_KEY } from '../queryClient';

import type { RefreshResponse, TokenPair } from '#shared';

/** Passed in by the caller (`request`): importing `http` here would create a cycle. */
type Send = <T>(url: string, config: { method: 'POST'; body: unknown }) => Promise<T>;

const LOCK_NAME = 'authTokens.refresh';

let inFlight: Promise<void> | null = null;

/** False after a logout, or when another tab has saved a new pair. */
const isStillStored = (sent: TokenPair): boolean =>
  getAuthTokens()?.refreshToken === sent.refreshToken;

/** The server has seen the token and refused it. Other failures may pass on a retry. */
const isRejected = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 400 || error.status === 401);

async function exchange(send: Send, sent: TokenPair): Promise<void> {
  try {
    const next = await send<RefreshResponse>('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken: sent.refreshToken },
    });

    if (isStillStored(sent)) {
      setAuthTokens(next);
    }
  } catch (error) {
    if (isRejected(error) && isStillStored(sent)) {
      clearAuthTokens();
      // The retry goes out as a guest and succeeds, so no query would report the sign-out.
      void queryClient.invalidateQueries({ queryKey: SESSION_KEY });
    }
  }
}

/** One tab at a time. Without Web Locks (plain http, old browsers) the tabs are not coordinated. */
function withTabLock(run: () => Promise<void>): Promise<void> {
  return 'locks' in navigator ? navigator.locks.request(LOCK_NAME, run) : run();
}

async function runRefresh(send: Send): Promise<void> {
  const stale = getAuthTokens();

  if (!stale) {
    return;
  }

  await withTabLock(async () => {
    // While this tab waited, another one may have renewed the pair or signed out.
    if (isStillStored(stale)) {
      await exchange(send, stale);
    }
  });
}

/**
 * Exchanges the refresh token for a new pair. Never rejects: the result is what `authTokens`
 * holds afterwards. A refresh token works only once, so parallel callers share one request,
 * and tabs take turns.
 */
export function refreshTokens(send: Send): Promise<void> {
  inFlight ??= runRefresh(send).finally(() => {
    inFlight = null;
  });

  return inFlight;
}
