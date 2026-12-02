import { queryOptions } from '@tanstack/react-query';
import type { FavoritesList } from '#shared';
import { fetchFavorites } from '../fetchFavorites';

/** The list changes only through our own toggles, which invalidate it: 30 seconds is enough. */
const LIST_STALE_TIME = 30_000;

type FavoritesKey = readonly ['favorites'];
type FavoritesListKey = readonly [...FavoritesKey, 'list'];

/** Options for useQuery: the queryKey is tagged with FavoritesList, so the cache knows the data type. */
type FavoritesListOptions<TData> = ReturnType<
  typeof queryOptions<FavoritesList, Error, TData, FavoritesListKey>
>;

const listOptions = <TData>(select?: (list: FavoritesList) => TData): FavoritesListOptions<TData> =>
  queryOptions({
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

  list: (): FavoritesListOptions<FavoritesList> => listOptions<FavoritesList>(),

  /**
   * Only the number of favorites. The same key as `list()`, so it shares its request and cache;
   * `select` re-renders the caller only when the number changes, not on every list change.
   */
  count: (): FavoritesListOptions<number> => listOptions((list) => list.count),
};
