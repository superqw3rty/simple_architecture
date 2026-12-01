// The public face of the API layer: query factories, write endpoints for tasks and the cache.
// Import from '@/api'; read endpoints, http, config and createQueryClient stay internal.
export { queryClient } from './core/queryClient';
export { addFavorite, favoriteQueries, removeFavorite } from './favorites';
export { showQueries } from './shows';
