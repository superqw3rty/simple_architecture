import { useQuery } from '@tanstack/react-query';
import { type RefObject, useCallback, useMemo, useRef } from 'react';

import { favoriteQueries } from '@/api';
import { LIST_STATE } from '@/constants/listState';
import { usePageHeading } from '@/logic/hooks/usePageHeading';
import { useRequireSignIn } from '@/logic/hooks/useRequireSignIn';
import { useSession } from '@/logic/hooks/useSession';
import type { ListState } from '@/types/listState';
import type { ShowListItem } from '@/types/show';

import { useFocusAfterRemoval } from './hooks/useFocusAfterRemoval';
import { getStatusText } from './utils/getStatusText';
import { toListItems } from './utils/toListItems';

interface UseFavoritesResult {
  mainRef: RefObject<HTMLElement | null>;
  headingRef: RefObject<HTMLHeadingElement | null>;
  state: ListState;
  shows: ShowListItem[];
  statusText: string;
  isStatusHidden: boolean;
  onRetry: () => void;
}

export function useFavorites(): UseFavoritesResult {
  useRequireSignIn('/favorites');
  const { isSignedIn, isFailed, retry } = useSession();
  const { data, isLoading, isError, refetch } = useQuery(
    favoriteQueries.list({ enabled: isSignedIn }),
  );
  const mainRef = useRef<HTMLElement>(null);
  const headingRef = usePageHeading();
  const shows = useMemo(() => toListItems(data?.items ?? []), [data]);

  useFocusAfterRemoval(headingRef, shows.length);

  // Retry swaps the message for the skeleton: the focused button goes, focus moves to <main>.
  const onRetry = useCallback((): void => {
    mainRef.current?.focus();

    if (isFailed) {
      retry();
    } else {
      void refetch();
    }
  }, [isFailed, retry, refetch]);

  let state: ListState = LIST_STATE.list;

  // A disabled query is not "loading": without the session check a guest would see "0 shows".
  if (isFailed) {
    state = LIST_STATE.error;
  } else if (!isSignedIn || isLoading) {
    state = LIST_STATE.loading;
  } else if (isError && data === undefined) {
    state = LIST_STATE.error;
  } else if (data !== undefined && shows.length === 0) {
    state = LIST_STATE.empty;
  }

  return {
    mainRef,
    headingRef,
    state,
    shows,
    statusText: getStatusText(state, shows.length),
    isStatusHidden: state !== LIST_STATE.list,
    onRetry,
  };
}
