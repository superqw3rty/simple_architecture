import { ApiError } from '../../core/ApiError';

const LIMIT_STATUS = 409;

/**
 * Tells a full favorites list from any other failure of addFavorite (409, D-69).
 * The status code stays inside the API layer: a task asks this question, not `error.status === 409`.
 */
export function isFavoritesLimitError(error: unknown): boolean {
  return error instanceof ApiError && error.status === LIMIT_STATUS;
}
