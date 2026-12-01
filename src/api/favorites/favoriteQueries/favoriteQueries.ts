import { queryOptions } from '@tanstack/react-query';
import type { FavoritesList } from '#shared';
import { fetchFavorites } from '../fetchFavorites';

/** The list changes only through our own toggles, which invalidate it: 30 seconds is enough. */
const LIST_STALE_TIME = 30_000;

type FavoritesKey = readonly ['favorites'];
type FavoritesListKey = readonly [...FavoritesKey, 'list'];

/** Options for useQuery: the queryKey is tagged with FavoritesList, so the cache knows the data type. */
type FavoritesListOptions = ReturnType<
  typeof queryOptions<FavoritesList, Error, FavoritesList, FavoritesListKey>
>;

/**
 * Query factory for favorites, the counterpart of showQueries. Keys are hierarchical, so
 * `invalidateQueries({ queryKey: favoriteQueries.all() })` refreshes the list and the counter.
 *
 * @example
 * const { data } = useQuery(favoriteQueries.list());
 */
export const favoriteQueries = {
  all: (): FavoritesKey => ['favorites'] as const,

  list: (): FavoritesListOptions =>
    queryOptions({
      queryKey: [...favoriteQueries.all(), 'list'] as const,
      queryFn: ({ signal }) => fetchFavorites(signal),
      staleTime: LIST_STALE_TIME,
    }),
};
