import type { FavoriteStatus } from '#shared';
import { addFavorite, favoriteQueries, queryClient, removeFavorite, showQueries } from '@/api';

// The user taps the star: adds the show to the favorites, or removes it if it already is one.
// Then refreshes everything that shows the favorites: search results, the list and the counter.
// Resolves only after that, so the caller's "pending" lasts until the screen is up to date.
//
// isFavorite: the state the star is in now; the task switches it to the opposite.
// Throws the error of the API call as it came (ApiError, 409 at the favorites limit): the presenter reads its
// `status` to pick the text. Nothing is refreshed after a failure.
export async function toggleFavorite(id: number, isFavorite: boolean): Promise<FavoriteStatus> {
  const result = isFavorite ? await removeFavorite(id) : await addFavorite(id);

  await Promise.all([
    queryClient.invalidateQueries({ queryKey: showQueries.all() }),
    queryClient.invalidateQueries({ queryKey: favoriteQueries.all() }),
  ]);

  return result;
}
