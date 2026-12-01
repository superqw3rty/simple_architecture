export function formatFavoritesCount(count: number): string {
  return `${count} ${count === 1 ? 'show' : 'shows'}`;
}
