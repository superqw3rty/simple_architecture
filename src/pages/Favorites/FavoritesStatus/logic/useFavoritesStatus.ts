import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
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

  return { hasError: state === 'error', isEmpty: state === 'empty', onFindShows };
}
