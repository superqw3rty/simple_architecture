import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '#server/app.ts';
import { resetCache } from '#server/entities/cache/index.ts';
import { resetFavorites } from '#server/entities/favorites/index.ts';
import { signAccessToken } from '#server/token/index.ts';
import type { FavoritesList, FavoriteStatus, ShowsPage } from '#shared';

const ALICE = 'alice@mail.com';
const BOB = 'bob@mail.com';

// TVmaze: /shows/:id answers with that show, 404 for id 404; search finds shows 1 and 2.
const fetchMock = vi.fn<typeof fetch>((input) => {
  const path = new URL(String(input)).pathname;
  if (path === '/search/shows') {
    return Promise.resolve(Response.json([1, 2].map((id) => ({ score: 1, show: { id } }))));
  }
  const id = Number(path.split('/').pop());
  return Promise.resolve(
    id === 404 ? new Response(null, { status: 404 }) : Response.json({ id, name: `Show ${id}` }),
  );
});

const bearer = async (email: string): Promise<Record<string, string>> => ({
  Authorization: `Bearer ${await signAccessToken(email)}`,
});

const send = async (method: string, path: string, email?: string): Promise<Response> =>
  app.request(`/api${path}`, {
    method,
    headers: email === undefined ? {} : await bearer(email),
  });

const json = async <T>(response: Promise<Response>): Promise<T> => (await response).json() as T;

describe('/api/favorites', () => {
  beforeEach(() => {
    resetCache();
    resetFavorites();
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['GET', '/favorites'],
    ['PUT', '/favorites/1'],
    ['DELETE', '/favorites/1'],
  ])('%s %s answers 401 to a guest', async (method, path) => {
    const forged = { method, headers: { Authorization: 'Bearer garbage' } };

    expect((await send(method, path)).status).toBe(401);
    expect((await app.request(`/api${path}`, forged)).status).toBe(401);
  });

  it('adds idempotently, lists in the order added and removes', async () => {
    expect(await json<FavoriteStatus>(send('PUT', '/favorites/1', ALICE))).toEqual({
      isFavorite: true,
      count: 1,
    });
    await send('PUT', '/favorites/2', ALICE);
    await send('PUT', '/favorites/2', ALICE);

    const list = await json<FavoritesList>(send('GET', '/favorites', ALICE));
    expect(list.items.map((show) => show.id)).toEqual([1, 2]);
    expect(list.count).toBe(2);

    expect(await json<FavoriteStatus>(send('DELETE', '/favorites/1', ALICE))).toEqual({
      isFavorite: false,
      count: 1,
    });
    expect((await send('DELETE', '/favorites/1', ALICE)).status).toBe(200);
  });

  it('keeps the favorites of two users apart', async () => {
    await send('PUT', '/favorites/1', ALICE);

    expect(await json<FavoritesList>(send('GET', '/favorites', BOB))).toEqual({
      items: [],
      count: 0,
    });
  });

  it.each(['abc', '0', '-1', '1.5', '12abc'])('answers 400 for a show id "%s"', async (id) => {
    expect((await send('PUT', `/favorites/${id}`, ALICE)).status).toBe(400);
    expect((await send('DELETE', `/favorites/${id}`, ALICE)).status).toBe(400);
  });

  it('answers 404 for a show TVmaze does not know', async () => {
    expect((await send('PUT', '/favorites/404', ALICE)).status).toBe(404);
  });

  it('marks favorites in the search of that user only', async () => {
    await send('PUT', '/favorites/2', ALICE);

    const alice = await json<ShowsPage>(send('GET', '/shows?q=murder', ALICE));
    const anonymous = await json<ShowsPage>(send('GET', '/shows?q=murder'));

    expect(alice.items.map((show) => show.isFavorite)).toEqual([false, true]);
    expect(anonymous.items.every((show) => !show.isFavorite)).toBe(true);
  });
});
