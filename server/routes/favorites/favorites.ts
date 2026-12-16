import { addToFavorites } from '#server/tasks/addToFavorites/index.ts';
import { getFavorites } from '#server/tasks/getFavorites/index.ts';
import { removeFromFavorites } from '#server/tasks/removeFromFavorites/index.ts';
import type { ApiErrorBody, FavoritesList, FavoriteStatus } from '#shared';
import { Hono } from 'hono';
import { type AppEnv, requireUser } from '../middleware/user/index.ts';

export const favorites = new Hono<AppEnv>();

// A TVmaze show id: a positive whole number, nothing else ("12abc", "-1", "1.5" are not).
function parseShowId(value: string): number | null {
  const id = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(id) && id > 0 ? id : null;
}

const INVALID_ID: ApiErrorBody = { error: 'Show id must be a positive integer' };

// Every handler needs the user: without a valid access token requireUser answers 401.
favorites.get('/', (c) => c.json<FavoritesList>(getFavorites(requireUser(c))));

favorites.put('/:id', async (c) => {
  const userId = requireUser(c);
  const id = parseShowId(c.req.param('id'));

  if (id === null) {
    return c.json(INVALID_ID, 400);
  }

  return c.json<FavoriteStatus>(await addToFavorites(userId, id));
});

favorites.delete('/:id', (c) => {
  const userId = requireUser(c);
  const id = parseShowId(c.req.param('id'));
  if (id === null) {
    return c.json(INVALID_ID, 400);
  }
  return c.json<FavoriteStatus>(removeFromFavorites(userId, id));
});
