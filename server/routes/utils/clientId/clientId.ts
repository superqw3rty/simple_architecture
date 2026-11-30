import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

// What routes can read from the context: c.get('clientId').
export interface AppEnv {
  Variables: { clientId: string | null };
}

export const CLIENT_ID_HEADER = 'X-Client-Id';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Runs on every request (D-59). A missing or malformed id becomes null: search still works,
// favorites answer 400 through requireClientId. Lower case, so one browser is one key.
export const readClientId = createMiddleware<AppEnv>(async (c, next) => {
  const value = c.req.header(CLIENT_ID_HEADER)?.trim() ?? '';

  c.set('clientId', UUID.test(value) ? value.toLowerCase() : null);

  await next();
});

// For routes that cannot work without a browser id; handleError turns the throw into 400.
export function requireClientId(c: Context<AppEnv>): string {
  const clientId = c.get('clientId') ?? null;

  if (clientId === null) {
    throw new HTTPException(400, { message: `Header ${CLIENT_ID_HEADER} with a UUID is required` });
  }

  return clientId;
}
