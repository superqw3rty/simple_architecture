import { request } from '../../core/http';

import type { FavoritesList } from '#shared';

/**
 * The favorites of the signed-in user (the server knows who it is by the access token).
 *
 * @param signal pass the one from the query context (see favoriteQueries) so the call can be cancelled.
 * @throws ApiError on a network or server failure.
 */
export function fetchFavorites(signal?: AbortSignal): Promise<FavoritesList> {
  return request<FavoritesList>('/api/favorites', { signal });
}
