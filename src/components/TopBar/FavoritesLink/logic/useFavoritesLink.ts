import { useQuery } from '@tanstack/react-query';

import { favoriteQueries } from '@/api';

interface UseFavoritesLinkResult {
  // The badge shows only a known, non-zero number: not while loading, not after a failure, not for 0 (Figma).
  hasCount: boolean;
  count: number;
}

// The same cache entry as the favorites page, so the bar and the page share one request.
export function useFavoritesLink(): UseFavoritesLinkResult {
  const { data } = useQuery(favoriteQueries.count());

  return { hasCount: data !== undefined && data > 0, count: data ?? 0 };
}
