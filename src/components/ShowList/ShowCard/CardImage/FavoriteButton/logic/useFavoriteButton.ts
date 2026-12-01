import { useCallback, useState } from 'react';
import { toggleFavorite } from '@/logic/tasks/toggleFavorite';
import type { ShowListItem } from '@/types/show';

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
      .catch(() => {
        // The star stays as it was. The error toast comes with the Toaster.
      })
      .finally(() => setIsPending(false));
  }, [id, isFavorite, isPending]);

  return { label: `Favorite ${name || 'show'}`, isPressed: isFavorite, isPending, onClick };
}
