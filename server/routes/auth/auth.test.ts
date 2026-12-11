import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '#server/app.ts';
import { resetCache } from '#server/entities/cache/index.ts';
import { resetFavorites } from '#server/entities/favorites/index.ts';
import { resetRefreshTokens } from '#server/entities/refreshTokens/index.ts';
import type { FavoritesList, LoginResponse, Session, TokenPair } from '#shared';

const post = async (path: string, body: string): Promise<Response> =>
  app.request(`/api/auth${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

const json = async <T>(response: Response | Promise<Response>): Promise<T> =>
  (await response).json() as T;

const signIn = (email: string): Promise<LoginResponse> =>
  json(post('/login', JSON.stringify({ email })));

const bearer = (token: string): RequestInit => ({ headers: { Authorization: `Bearer ${token}` } });

describe('/api/auth', () => {
  beforeEach(() => {
    resetCache();
    resetFavorites();
    resetRefreshTokens();
    vi.stubGlobal('fetch', () => Promise.resolve(Response.json({ id: 1, name: 'Show 1' })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('signs in with a normalized email and answers who is signed in', async () => {
    const { user, accessToken } = await signIn(' Alice@Mail.com ');

    expect(user).toEqual({ email: 'alice@mail.com' });
    expect(await json<Session>(app.request('/api/auth/session', bearer(accessToken)))).toEqual({
      user,
    });
  });

  it('answers a guest session without a token', async () => {
    const response = await app.request('/api/auth/session');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user: null });
  });

  it('answers 401 to a session with a bad token', async () => {
    const response = await app.request('/api/auth/session', bearer('garbage'));

    expect(response.status).toBe(401);
  });

  it('signs in, refreshes and logs out whatever the Authorization header says', async () => {
    const send = async (path: string, body: object): Promise<Response> =>
      app.request(`/api/auth${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer garbage' },
        body: JSON.stringify(body),
      });

    const first = await send('/login', { email: 'alice@mail.com' });
    const { refreshToken } = await json<LoginResponse>(first);
    const second = await send('/refresh', { refreshToken });
    const pair = await json<TokenPair>(second);
    const last = await send('/logout', { refreshToken: pair.refreshToken });

    expect([first.status, second.status, last.status]).toEqual([200, 200, 200]);
  });

  it.each(['{"email":"alice"}', '{}', 'null', '{oops', ''])(
    'answers 400 to a login with the body %j',
    async (body) => {
      expect((await post('/login', body)).status).toBe(400);
    },
  );

  it.each(['/refresh', '/logout'])('answers 400 to %s without a refresh token', async (path) => {
    for (const body of ['{}', '{"refreshToken":""}', '{"refreshToken":1}', '{oops']) {
      expect((await post(path, body)).status).toBe(400);
    }
  });

  it.each(['/login', '/refresh', '/logout'])('answers 413 to a huge body on %s', async (path) => {
    const response = await post(path, JSON.stringify({ email: 'a'.repeat(5000) }));

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: 'Body is too large' });
  });

  it('accepts a refresh token only once', async () => {
    const { refreshToken } = await signIn('alice@mail.com');
    const body = JSON.stringify({ refreshToken });

    const pair = await json<TokenPair>(post('/refresh', body));

    expect(pair.refreshToken).not.toBe(refreshToken);
    expect((await post('/refresh', body)).status).toBe(401);
  });

  it('revokes the refresh token on logout, and logging out twice is fine', async () => {
    const { refreshToken } = await signIn('alice@mail.com');
    const body = JSON.stringify({ refreshToken });

    expect(await json(post('/logout', body))).toEqual({ ok: true });
    expect((await post('/logout', body)).status).toBe(200);
    expect((await post('/refresh', body)).status).toBe(401);
  });

  it('keeps the favorites of a user who signs out and in again', async () => {
    const first = await signIn('alice@mail.com');
    await app.request('/api/favorites/1', { method: 'PUT', ...bearer(first.accessToken) });
    await post('/logout', JSON.stringify({ refreshToken: first.refreshToken }));

    const second = await signIn('ALICE@mail.com');
    const list = await json<FavoritesList>(
      app.request('/api/favorites', bearer(second.accessToken)),
    );

    expect(list.items.map((show) => show.id)).toEqual([1]);
  });
});
