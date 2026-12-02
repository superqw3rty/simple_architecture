import type { Show, ShowListItem } from '@/types/show';

export function toListItems(shows: Show[]): ShowListItem[] {
  return shows.map((show) => ({ ...show, isFavorite: true }));
}
