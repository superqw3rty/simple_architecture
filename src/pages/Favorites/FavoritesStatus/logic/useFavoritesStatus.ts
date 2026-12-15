import { useNavigate } from '@tanstack/react-router';
import { useCallback } from 'react';

import { LIST_STATE } from '@/constants/listState';

import type { FavoritesStatusProps } from '../FavoritesStatus';

interface UseFavoritesStatusResult {
  hasError: boolean;
  isEmpty: boolean;
  onFindShows: () => void;
}

export function useFavoritesStatus({ state }: FavoritesStatusProps): UseFavoritesStatusResult {
  const navigate = useNavigate();

  const onFindShows = useCallback((): void => {
    void navigate({ to: '/' });
  }, [navigate]);

  return { hasError: state === LIST_STATE.error, isEmpty: state === LIST_STATE.empty, onFindShows };
}
