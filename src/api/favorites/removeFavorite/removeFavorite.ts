import { request } from '../../core/http';

import type { FavoriteStatus } from '#shared';

/**
 * Removes a show from the favorites of the signed-in user. Idempotent: removing a show
 * that is not there is not an error.
 *
 * @throws ApiError on a network or server failure.
 */
export function removeFavorite(id: number, signal?: AbortSignal): Promise<FavoriteStatus> {
  return request<FavoriteStatus>(`/api/favorites/${id}`, { method: 'DELETE', signal });
}
