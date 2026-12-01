import { useQuery } from '@tanstack/react-query';
import { favoriteQueries } from '@/api';

interface UseFavoritesLinkResult {
  // Known only after the first answer: until then (and when it fails) the link has no number.
  hasCount: boolean;
  count: number;
}

// The same query as the favorites page, so the bar and the page share one request and one cache.
export function useFavoritesLink(): UseFavoritesLinkResult {
  const { data } = useQuery({ ...favoriteQueries.list(), select: (list) => list.count });

  return { hasCount: data !== undefined, count: data ?? 0 };
}
