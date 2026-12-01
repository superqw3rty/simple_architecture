import type { FavoritesList } from '#shared';
import { request } from '../../core/http';

/**
 * The favorites of this browser (the server tells them apart by X-Client-Id).
 *
 * @param signal pass the one from the query context (see favoriteQueries) so the call can be cancelled.
 * @throws ApiError on a network or server failure.
 */
export function fetchFavorites(signal?: AbortSignal): Promise<FavoritesList> {
  return request<FavoritesList>('/api/favorites', { signal });
}
