// The public face of the API layer: query factories, write endpoints for tasks and the cache.
// Import from '@/api'; read endpoints, http, config, ApiError and createQueryClient stay internal:
// a failed write is told apart by a question like isFavoritesLimitError, not by its HTTP status (D-86).
export { authQueries, isInvalidEmailError, login, logout } from './auth';
export { isUnauthorizedError } from './core/ApiError';
export { queryClient } from './core/queryClient';
export { addFavorite, favoriteQueries, isFavoritesLimitError, removeFavorite } from './favorites';
export { showQueries } from './shows';
