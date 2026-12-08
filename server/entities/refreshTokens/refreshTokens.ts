// Entity: refresh tokens that are still alive, by their jti (D-88). Storage only: rules live in tasks.
// No expiry here (D-96): the token's own `exp` is checked before anything is looked up.
type Jti = string;
export type UserId = string;

// Memory guard: sign-ins with no logout pile up, so the oldest entry goes once the cap is hit.
export const MAX_REFRESH_TOKENS = 10_000;

const refreshTokens: Map<Jti, UserId> = new Map();

export function putRefreshToken(jti: Jti, userId: UserId): void {
  refreshTokens.set(jti, userId);

  if (refreshTokens.size > MAX_REFRESH_TOKENS) {
    const oldest = refreshTokens.keys().next().value;

    if (oldest !== undefined) {
      refreshTokens.delete(oldest);
    }
  }
}

// Read and delete in one synchronous step: a refresh token works once (rotation), even when
// two requests bring it at the same time.
export function takeRefreshToken(jti: Jti): UserId | null {
  const userId = refreshTokens.get(jti) ?? null;

  refreshTokens.delete(jti);

  return userId;
}

export function deleteRefreshToken(jti: Jti): void {
  refreshTokens.delete(jti);
}

export function resetRefreshTokens(): void {
  refreshTokens.clear();
}
