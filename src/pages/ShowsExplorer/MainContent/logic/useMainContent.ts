import { useRef, type RefObject } from 'react';
import type { ShowsPage } from '@/types/show';
import { useShowsSearch } from './hooks/useShowsSearch';

interface UseMainContentResult {
  mainRef: RefObject<HTMLElement | null>;
  // Set only when there is something to list: an empty search is isEmpty instead.
  results: ShowsPage | null;
  isIdle: boolean;
  isLoading: boolean;
  isBusy: boolean;
  hasError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
}

export function useMainContent(): UseMainContentResult {
  const { results, isIdle, isLoading, isFetching, isSuccess, isError, refetch } = useShowsSearch();
  const mainRef = useRef<HTMLElement>(null);
  const hasShows = (results?.totalAll ?? 0) > 0;

  return {
    mainRef,
    results: isSuccess && hasShows ? results : null,
    isIdle,
    isLoading,
    // Paging keeps the previous page on screen without isLoading: busy covers that wait too.
    isBusy: isFetching,
    hasError: isError,
    isEmpty: isSuccess && !hasShows,
    // Retry swaps the message for the skeleton: the focused button goes, focus moves to <main>.
    onRetry: (): void => {
      mainRef.current?.focus();
      void refetch();
    },
  };
}
