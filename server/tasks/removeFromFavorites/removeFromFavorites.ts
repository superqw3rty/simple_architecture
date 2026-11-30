import {
  type ClientId,
  countFavorites,
  deleteFavorite,
  type ShowId,
} from '#server/entities/favorites/index.ts';
import type { FavoriteStatus } from '#shared';

// Idempotent: removing a show that is not there is not an error, the answer is the same.
export function removeFromFavorites(clientId: ClientId, showId: ShowId): FavoriteStatus {
  deleteFavorite(clientId, showId);
  return { isFavorite: false, count: countFavorites(clientId) };
}
