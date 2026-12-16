import { queryOptions } from '@tanstack/react-query';

import { fetchFavorites } from '../fetchFavorites';

import type { FavoritesList } from '#shared';

/** The list changes only through our own toggles, which invalidate it: 30 seconds is enough. */
const LIST_STALE_TIME = 30_000;

type FavoritesKey = readonly ['favorites'];
type FavoritesListKey = readonly [...FavoritesKey, 'list'];

/** Options for useQuery: the queryKey is tagged with FavoritesList, so the cache knows the data type. */
type FavoritesListOptions<TData> = ReturnType<
  typeof queryOptions<FavoritesList, Error, TData, FavoritesListKey>
>;

interface FavoritesQueryParams {
  /** Pass false for a guest: the server would answer 401. */
  enabled?: boolean;
}

const listOptions = <TData>(
  { enabled = true }: FavoritesQueryParams,
  select?: (list: FavoritesList) => TData,
): FavoritesListOptions<TData> =>
  queryOptions({
    enabled,
    queryKey: [...favoriteQueries.all(), 'list'] as const,
    queryFn: ({ signal }) => fetchFavorites(signal),
    staleTime: LIST_STALE_TIME,
    select,
  });

/**
 * Query factory for favorites, the counterpart of showQueries. Keys are hierarchical, so
 * `invalidateQueries({ queryKey: favoriteQueries.all() })` refreshes the list and the counter.
 *
 * @example
 * const { data } = useQuery(favoriteQueries.list());
 * const { data: count } = useQuery(favoriteQueries.count());
 */
export const favoriteQueries = {
  all: (): FavoritesKey => ['favorites'] as const,

  list: (params: FavoritesQueryParams = {}): FavoritesListOptions<FavoritesList> =>
    listOptions<FavoritesList>(params),

  /**
   * Only the number of favorites. The same key as `list()`, so it shares its request and cache;
   * `select` re-renders the caller only when the number changes, not on every list change.
   */
  count: (params: FavoritesQueryParams = {}): FavoritesListOptions<number> =>
    listOptions(params, (list) => list.count),
};
