import { type RefObject, useRef } from 'react';

import type { ShowsPage } from '@/types/show';

import { SEARCH_STATE } from '../constants';
import type { SearchState } from '../types';
import { useShowsSearch } from './hooks/useShowsSearch';

interface UseMainContentResult {
  mainRef: RefObject<HTMLElement | null>;
  state: SearchState;
  results: ShowsPage | null;
  isBusy: boolean;
  onRetry: () => void;
}

export function useMainContent(): UseMainContentResult {
  const { state, results, isFetching, refetch } = useShowsSearch();
  const mainRef = useRef<HTMLElement>(null);

  return {
    mainRef,
    state,
    results: state === SEARCH_STATE.list ? results : null,
    isBusy: isFetching,
    onRetry: (): void => {
      mainRef.current?.focus();
      void refetch();
    },
  };
}
