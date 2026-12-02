import { useCallback, useState } from 'react';
import { toggleFavorite } from '@/logic/tasks/toggleFavorite';
import { showToast } from '@/stores/toasts';
import type { ShowListItem } from '@/types/show';
import { UNTITLED } from '../constants';
import { getFailureToast } from './utils/getFailureToast';
import { getResultToast } from './utils/getResultToast';

interface UseFavoriteButtonProps {
  show: ShowListItem;
}

interface UseFavoriteButtonResult {
  // The state is in aria-pressed, so the name stays the same: "Favorite Murder", pressed or not.
  label: string;
  isPressed: boolean;
  isPending: boolean;
  onClick: () => void;
}

export function useFavoriteButton({ show }: UseFavoriteButtonProps): UseFavoriteButtonResult {
  const [isPending, setIsPending] = useState(false);
  const { id, name, isFavorite } = show;

  const onClick = useCallback((): void => {
    // The button stays focusable while it waits, so a second press has to be ignored here.
    if (isPending) {
      return;
    }
    setIsPending(true);
    toggleFavorite(id, isFavorite)
      .then((status) => getResultToast(status.isFavorite, name))
      .catch(getFailureToast)
      .then(({ kind, text }) => showToast(kind, text))
      .finally(() => setIsPending(false));
  }, [id, name, isFavorite, isPending]);

  return { label: `Favorite ${name || UNTITLED}`, isPressed: isFavorite, isPending, onClick };
}
