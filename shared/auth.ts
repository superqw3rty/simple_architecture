// API contract: /api/auth (docs/ai/auth.md, D-88, D-95)

/** A signed-in user. The email is the user id, already trimmed and lower-cased by the server. */
export interface User {
  email: string;
}

/** Access goes in `Authorization: Bearer`, refresh only in the body of /refresh and /logout. */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/** POST /api/auth/login — 400 when the email is not valid. */
export interface LoginRequest {
  email: string;
}

export type LoginResponse = TokenPair & { user: User };

/** POST /api/auth/refresh — 400 without the field, 401 when revoked, expired or forged. */
export interface RefreshRequest {
  refreshToken: string;
}

/** POST /api/auth/refresh */
export type RefreshResponse = TokenPair;

/** POST /api/auth/logout — 400 without the field; a revoked or bad token is not an error. */
export type LogoutRequest = RefreshRequest;

export interface LogoutResponse {
  ok: true;
}

/**
 * GET /api/auth/session — 200 without a token: a guest is { user: null }, not an error.
 * A token that is expired or forged gets 401, so the client knows it has to refresh (D-98).
 */
export interface Session {
  user: User | null;
}
