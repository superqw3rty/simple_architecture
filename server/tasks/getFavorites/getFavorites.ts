import { type UserId, countFavorites, listFavorites } from '#server/entities/favorites/index.ts';
import type { FavoritesList } from '#shared';

export function getFavorites(userId: UserId): FavoritesList {
  return { items: listFavorites(userId), count: countFavorites(userId) };
}
