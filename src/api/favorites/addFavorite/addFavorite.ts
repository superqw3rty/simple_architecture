import type { FavoriteStatus } from '#shared';
import { request } from '../../core/http';

/**
 * Adds a show to the favorites of the signed-in user. Idempotent: adding twice is the same as once.
 * Writes go through a task (D-56), never straight from a component.
 *
 * @throws ApiError: 404 for an unknown show, 409 when the favorites limit is reached.
 */
export function addFavorite(id: number, signal?: AbortSignal): Promise<FavoriteStatus> {
  return request<FavoriteStatus>(`/api/favorites/${id}`, { method: 'PUT', signal });
}
