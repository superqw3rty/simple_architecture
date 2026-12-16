import {
  type UserId,
  countFavorites,
  isFavorite,
  putFavorite,
  type ShowId,
} from '#server/entities/favorites/index.ts';
import { LimitError } from '#server/error.ts';
import { mapShow } from '#server/tvmaze/mapShow.ts';
import type { TvMazeShow } from '#server/tvmaze/types.ts';
import type { FavoriteStatus } from '#shared';
import { fetchWithCache } from '../fetchWithCache/index.ts';

// Memory guard (D-90): one user keeps at most this many shows.
export const MAX_FAVORITES_PER_USER = 200;

// Idempotent: a show already in favorites is neither fetched nor stored again.
// The show comes from TVmaze by id, so a client cannot store a show of its own making.
export async function addToFavorites(
  userId: UserId,
  showId: ShowId,
  now = Date.now(),
): Promise<FavoriteStatus> {
  if (!isFavorite(userId, showId)) {
    const show = mapShow(await fetchWithCache<TvMazeShow>(`/shows/${showId}`, now));
    // Checked after the await: two requests in flight at once must not both pass the limit.
    if (!isFavorite(userId, showId) && countFavorites(userId) >= MAX_FAVORITES_PER_USER) {
      throw new LimitError(`A user keeps at most ${MAX_FAVORITES_PER_USER} favorites`);
    }
    putFavorite(userId, show);
  }

  return { isFavorite: true, count: countFavorites(userId) };
}
