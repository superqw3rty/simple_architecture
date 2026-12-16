import type { Show } from '#shared';

// Entity: favorites of every user, kept in memory (D-90). Storage only: rules live in tasks.
export type UserId = string;
export type ShowId = number;

// A Map, not the HW's plain object, like the cache (D-64, D-69): it remembers the order
// shows were added in and removes keys without `delete obj[key]`.
const favorite: Map<UserId, Map<ShowId, Show>> = new Map();

// In the order the shows were added, oldest first (D-69): Map keeps that order.
export function listFavorites(userId: UserId): Show[] {
  return [...(favorite.get(userId)?.values() ?? [])];
}

export function isFavorite(userId: UserId, showId: ShowId): boolean {
  return favorite.get(userId)?.has(showId) ?? false;
}

export function countFavorites(userId: UserId): number {
  return favorite.get(userId)?.size ?? 0;
}

export function putFavorite(userId: UserId, show: Show): void {
  const shows = favorite.get(userId) ?? new Map<ShowId, Show>();
  shows.set(show.id, show);
  favorite.set(userId, shows);
}

// A user with nothing left is dropped, so it holds no memory.
export function deleteFavorite(userId: UserId, showId: ShowId): void {
  const shows = favorite.get(userId);
  shows?.delete(showId);
  if (shows?.size === 0) {
    favorite.delete(userId);
  }
}

export function resetFavorites(): void {
  favorite.clear();
}
