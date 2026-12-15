import { ApiError } from '../../core/ApiError';
import { request } from '../../core/http';

import type { FavoriteStatus } from '#shared';

const LIMIT_STATUS = 409;

/**
 * Adds a show to the favorites of the signed-in user. Idempotent: adding twice is the same as once.
 * Writes go through a task (D-56), never straight from a component.
 *
 * @throws ApiError: 404 for an unknown show, 409 when the favorites limit is reached.
 */
export function addFavorite(id: number, signal?: AbortSignal): Promise<FavoriteStatus> {
  return request<FavoriteStatus>(`/api/favorites/${id}`, { method: 'PUT', signal });
}

/**
 * Tells a full favorites list from any other failure of addFavorite (409, D-69).
 * The status code stays inside the API layer: a task asks this question, not `error.status === 409`.
 */
export function isFavoritesLimitError(error: unknown): boolean {
  return error instanceof ApiError && error.status === LIMIT_STATUS;
}
