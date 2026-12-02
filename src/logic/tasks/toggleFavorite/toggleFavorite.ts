import type { FavoriteStatus } from '#shared';
import {
  addFavorite,
  favoriteQueries,
  isFavoritesLimitError,
  queryClient,
  removeFavorite,
  showQueries,
} from '@/api';
import { TOGGLE_FAVORITE_ERROR } from './constants';
import type { ToggleFavoriteResult } from './types';

// The user taps the star: adds the show to the favorites, or removes it if it already is one.
// Then refreshes everything that shows the favorites: search results, the list and the counter.
// Resolves only after that, so the caller's "pending" lasts until the screen is up to date.
//
// isFavorite: the state the star is in now; the task switches it to the opposite.
// Never rejects: a failure comes back as `error` (D-86), and nothing is refreshed after it.
export async function toggleFavorite(
  id: number,
  isFavorite: boolean,
): Promise<ToggleFavoriteResult> {
  let status: FavoriteStatus;
  try {
    status = isFavorite ? await removeFavorite(id) : await addFavorite(id);
  } catch (error) {
    const reason = isFavoritesLimitError(error)
      ? TOGGLE_FAVORITE_ERROR.limit
      : TOGGLE_FAVORITE_ERROR.failed;
    return { isFavorite, error: reason };
  }

  await Promise.all([
    queryClient.invalidateQueries({ queryKey: showQueries.all() }),
    queryClient.invalidateQueries({ queryKey: favoriteQueries.all() }),
  ]);

  return { isFavorite: status.isFavorite, error: null };
}
