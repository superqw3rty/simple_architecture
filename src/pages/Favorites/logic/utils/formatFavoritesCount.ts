export function formatFavoritesCount(count: number): string {
  return `${count} saved ${count === 1 ? 'show' : 'shows'}`;
}
