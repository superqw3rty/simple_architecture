import { sign, verify } from 'hono/jwt';
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_SECONDS } from './constants.ts';
import { JWT_SECRET } from './secret.ts';

// The only place that knows about hono/jwt and the shape of the payload (auth.md, D-89).
type TokenType = 'access' | 'refresh';
type Payload = Awaited<ReturnType<typeof verify>>;

export interface RefreshClaims {
  email: string;
  jti: string;
}

const ALG = 'HS256';

function signToken(
  type: TokenType,
  claims: { sub: string; jti?: string },
  ttlSeconds: number,
  now: number,
): Promise<string> {
  // `exp` is in seconds, Date.now() is in milliseconds.
  const exp = Math.floor(now / 1000) + ttlSeconds;
  return sign({ ...claims, type, exp }, JWT_SECRET, ALG);
}

export function signAccessToken(email: string, now = Date.now()): Promise<string> {
  return signToken('access', { sub: email }, ACCESS_TOKEN_TTL_SECONDS, now);
}

export function signRefreshToken(email: string, jti: string, now = Date.now()): Promise<string> {
  return signToken('refresh', { sub: email, jti }, REFRESH_TOKEN_TTL_SECONDS, now);
}

// Forged, expired, malformed or of the other type: for the caller it is all "no token".
// Without the type check a 5-day refresh token would pass as an access token.
async function readPayload(token: string, type: TokenType): Promise<Payload | null> {
  try {
    const payload = await verify(token, JWT_SECRET, ALG);

    return payload.type === type ? payload : null;
  } catch {
    return null;
  }
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

export async function verifyAccessToken(token: string): Promise<string | null> {
  const payload = await readPayload(token, 'access');

  return isFilled(payload?.sub) ? payload.sub : null;
}

export async function verifyRefreshToken(token: string): Promise<RefreshClaims | null> {
  const payload = await readPayload(token, 'refresh');

  if (!isFilled(payload?.sub) || !isFilled(payload.jti)) {
    return null;
  }

  return { email: payload.sub, jti: payload.jti };
}
