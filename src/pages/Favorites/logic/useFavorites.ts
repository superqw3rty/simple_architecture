import { useCallback, useMemo, useRef, type RefObject } from 'react';
import { useQuery } from '@tanstack/react-query';
import { favoriteQueries } from '@/api';
import { usePageHeading } from '@/logic/hooks/usePageHeading';
import type { ShowListItem } from '@/types/show';
import type { FavoritesState } from '../types';
import { useFocusAfterRemoval } from './hooks/useFocusAfterRemoval';
import { formatFavoritesCount } from './utils/formatFavoritesCount';
import { toListItems } from './utils/toListItems';

interface UseFavoritesResult {
  mainRef: RefObject<HTMLElement | null>;
  headingRef: RefObject<HTMLHeadingElement | null>;
  state: FavoritesState;
  shows: ShowListItem[];
  countLabel: string;
  onRetry: () => void;
}

export function useFavorites(): UseFavoritesResult {
  const { data, isLoading, isError, refetch } = useQuery(favoriteQueries.list());
  const mainRef = useRef<HTMLElement>(null);
  const headingRef = usePageHeading();
  const shows = useMemo(() => toListItems(data?.items ?? []), [data]);

  useFocusAfterRemoval(headingRef, shows.length);

  // Retry swaps the message for the skeleton: the focused button goes, focus moves to <main>.
  const onRetry = useCallback((): void => {
    mainRef.current?.focus();
    void refetch();
  }, [refetch]);

  let state: FavoritesState = 'list';

  if (isLoading) {
    state = 'loading';
  } else if (isError && data === undefined) {
    state = 'error';
  } else if (data !== undefined && shows.length === 0) {
    state = 'empty';
  }

  return {
    mainRef,
    headingRef,
    state,
    shows,
    countLabel: formatFavoritesCount(shows.length),
    onRetry,
  };
}
