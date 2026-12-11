import { ValidationError } from '#server/error.ts';
import { login } from '#server/tasks/login/index.ts';
import { logout } from '#server/tasks/logout/index.ts';
import { refreshSession } from '#server/tasks/refreshSession/index.ts';
import type {
  ApiErrorBody,
  LoginResponse,
  LogoutResponse,
  RefreshResponse,
  Session,
} from '#shared';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { AppEnv } from '../middleware/user/index.ts';

export const auth = new Hono<AppEnv>();

// An email or a token is far smaller, and these routes read the body of anyone, signed in or not.
const MAX_BODY_BYTES = 4 * 1024;

auth.use(
  '/*',
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => c.json<ApiErrorBody>({ error: 'Body is too large' }, 413),
  }),
);

// A broken JSON body is the client's mistake (400 from the checks below), not a crash (500).
const readBody = async (c: Context): Promise<Record<string, unknown>> =>
  (await c.req.json().catch(() => null)) ?? {};

async function readRefreshToken(c: Context): Promise<string> {
  const { refreshToken } = await readBody(c);

  if (typeof refreshToken !== 'string' || refreshToken === '') {
    throw new ValidationError('Body must have a refreshToken');
  }

  return refreshToken;
}

auth.post('/login', async (c) => {
  const { email } = await readBody(c);

  return c.json<LoginResponse>(await login(email));
});

auth.post('/refresh', async (c) =>
  c.json<RefreshResponse>(await refreshSession(await readRefreshToken(c))),
);

auth.post('/logout', async (c) => {
  await logout(await readRefreshToken(c));

  return c.json<LogoutResponse>({ ok: true });
});

// 200 for a guest without a token: that is a normal answer, not an error.
// A bad token never gets here: readUser answers 401 first (D-98).
auth.get('/session', (c) => {
  const email = c.get('userId');

  return c.json<Session>({ user: email === null ? null : { email } });
});
