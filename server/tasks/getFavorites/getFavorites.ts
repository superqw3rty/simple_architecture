import { type ClientId, countFavorites, listFavorites } from '#server/entities/favorites/index.ts';
import type { FavoritesList } from '#shared';

export function getFavorites(clientId: ClientId): FavoritesList {
  return { items: listFavorites(clientId), count: countFavorites(clientId) };
}
