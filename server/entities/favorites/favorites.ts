import type { Show } from '#shared';

// Entity: favorites of every browser, kept in memory (D-59). Storage only: rules live in tasks.
export type ClientId = string;
export type ShowId = number;

// A Map, not the HW's plain object, like the cache (D-64, D-69): it remembers the order
// shows were added in and removes keys without `delete obj[key]`.
const favorite: Map<ClientId, Map<ShowId, Show>> = new Map();

// In the order the shows were added, oldest first (D-69): Map keeps that order.
export function listFavorites(clientId: ClientId): Show[] {
  return [...(favorite.get(clientId)?.values() ?? [])];
}

export function isFavorite(clientId: ClientId, showId: ShowId): boolean {
  return favorite.get(clientId)?.has(showId) ?? false;
}

export function countFavorites(clientId: ClientId): number {
  return favorite.get(clientId)?.size ?? 0;
}

export function putFavorite(clientId: ClientId, show: Show): void {
  const shows = favorite.get(clientId) ?? new Map<ShowId, Show>();
  shows.set(show.id, show);
  favorite.set(clientId, shows);
}

// A browser with nothing left is dropped, so it holds no memory.
export function deleteFavorite(clientId: ClientId, showId: ShowId): void {
  const shows = favorite.get(clientId);
  shows?.delete(showId);
  if (shows?.size === 0) {
    favorite.delete(clientId);
  }
}

export function resetFavorites(): void {
  favorite.clear();
}
