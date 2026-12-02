// The public face of the API layer: query factories, write endpoints for tasks and the cache.
// Import from '@/api'; read endpoints, http, config and createQueryClient stay internal.
// ApiError is public so a presenter can read the status of a failed write (409: the limit).
export { ApiError } from './core/ApiError';
export { queryClient } from './core/queryClient';
export { addFavorite, favoriteQueries, removeFavorite } from './favorites';
export { showQueries } from './shows';
