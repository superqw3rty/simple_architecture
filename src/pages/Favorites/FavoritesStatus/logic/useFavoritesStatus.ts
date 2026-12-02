import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { FavoritesStatusProps } from '../FavoritesStatus';
import { LIST_STATE } from '@/constants/listState';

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
