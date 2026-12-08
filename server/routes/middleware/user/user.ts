import { UnauthorizedError } from '#server/error.ts';
import { verifyAccessToken } from '#server/token/index.ts';
import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';

// What routes can read from the context: c.get('userId').
export interface AppEnv {
  Variables: { userId: string | null };
}

const BEARER = 'Bearer ';

// Runs on every request. No token or a bad one makes a guest, not an error:
// search works for everyone (D-92).
export const readUser = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith(BEARER) ? header.slice(BEARER.length).trim() : '';

  c.set('userId', token === '' ? null : await verifyAccessToken(token));

  await next();
});

// For routes that cannot work without a user. The 401 is what tells the client to refresh.
export function requireUser(c: Context<AppEnv>): string {
  const userId = c.get('userId') ?? null;

  if (userId === null) {
    throw new UnauthorizedError('Sign in required');
  }

  return userId;
}
