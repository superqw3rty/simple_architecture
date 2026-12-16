import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';

import { authQueries } from '@/api';

import type { User } from '#shared';

interface UseSessionResult {
  user: User | null;
  isSignedIn: boolean;
  // The server has answered "nobody". Not the same as !isSignedIn: that is also true while unknown.
  isGuest: boolean;
  // The request failed and there is nothing in the cache: who is here stays unknown.
  isFailed: boolean;
  isLoading: boolean;
  retry: () => void;
}

export function useSession(): UseSessionResult {
  const { data, isLoading, isError, refetch } = useQuery(authQueries.session());
  const user = data?.user ?? null;
  const retry = useCallback((): void => void refetch(), [refetch]);

  return {
    user,
    isSignedIn: user !== null,
    isGuest: data !== undefined && data.user === null,
    isFailed: isError && data === undefined,
    isLoading,
    retry,
  };
}
