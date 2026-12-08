import { signAccessToken, signRefreshToken } from '#server/token/index.ts';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { handleError } from '#server/routes/utils/handleError/index.ts';
import { type AppEnv, readUser, requireUser } from './user.ts';

const EMAIL = 'alice@mail.com';

// A tiny app: /read echoes what the middleware put into the context, /require insists on it.
const testApp = new Hono<AppEnv>();
testApp.use('*', readUser);
testApp.onError(handleError);
testApp.get('/read', (c) => c.json({ userId: c.get('userId') }));
testApp.get('/require', (c) => c.json({ userId: requireUser(c) }));

const send = async (path: string, header?: string): Promise<Response> =>
  testApp.request(path, { headers: header === undefined ? {} : { Authorization: header } });

describe('readUser', () => {
  it('puts the email of a valid access token into the context', async () => {
    const response = await send('/read', `Bearer ${await signAccessToken(EMAIL)}`);

    expect(await response.json()).toEqual({ userId: EMAIL });
  });

  it.each([undefined, '', 'Bearer', 'Bearer ', 'Bearer garbage', 'Basic YTpi'])(
    'makes a guest of %j',
    async (header) => {
      expect(await (await send('/read', header)).json()).toEqual({ userId: null });
    },
  );

  it('does not take a refresh token for an access token', async () => {
    const response = await send('/read', `Bearer ${await signRefreshToken(EMAIL, 'j1')}`);

    expect(await response.json()).toEqual({ userId: null });
  });
});

describe('requireUser', () => {
  it('returns the user when there is one', async () => {
    const response = await send('/require', `Bearer ${await signAccessToken(EMAIL)}`);

    expect(await response.json()).toEqual({ userId: EMAIL });
  });

  it('answers 401 for a guest', async () => {
    const response = await send('/require');

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Sign in required' });
  });
});
