import { UnauthorizedError } from '#server/error.ts';
import { verifyAccessToken } from '#server/token/index.ts';
import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';

// What routes can read from the context: c.get('userId').
export interface AppEnv {
  Variables: { userId: string | null };
}

const BEARER = 'Bearer ';

// Email of the access token in the header; 401 when the header is not a valid access token.
async function readBearer(header: string): Promise<string> {
  const token = header.startsWith(BEARER) ? header.slice(BEARER.length).trim() : '';
  const userId = token === '' ? null : await verifyAccessToken(token);

  if (userId === null) {
    throw new UnauthorizedError('Invalid access token');
  }

  return userId;
}

// Runs where the user matters (app.ts). No Authorization header is a guest: search works for
// everyone (D-92). A header that is not a valid access token is a 401, not a guest: that is
// how the client learns it has to refresh (D-98).
export const readUser = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization') ?? '';

  c.set('userId', header === '' ? null : await readBearer(header));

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
