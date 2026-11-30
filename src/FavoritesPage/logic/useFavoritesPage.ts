import type { RefObject } from 'react';
import { usePageHeading } from '@/hooks/usePageHeading';

interface UseFavoritesPageResult {
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function useFavoritesPage(): UseFavoritesPageResult {
  return { headingRef: usePageHeading() };
}
