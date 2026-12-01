import type { RefObject } from 'react';
import { usePageHeading } from '@/logic/hooks/usePageHeading';

interface UseFavoritesResult {
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function useFavorites(): UseFavoritesResult {
  return { headingRef: usePageHeading() };
}
