import { useRouter } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import type { StarIconProps } from '@/components/ui/StarIcon';
import { useSession } from '@/logic/hooks/useSession';
import { toggleFavorite } from '@/logic/tasks/toggleFavorite';
import { showToast } from '@/stores/toasts';
import type { ShowListItem } from '@/types/show';

import { UNTITLED } from '../constants';
import { getResultToast } from './utils/getResultToast';

interface UseFavoriteButtonProps {
  show: ShowListItem;
}

interface UseFavoriteButtonResult {
  // The state is in aria-pressed, so the name stays the same: "Favorite Murder", pressed or not.
  // For a guest the button leads to the login page: "Sign in to favorite Murder", not a toggle.
  label: string;
  isPressed: boolean | undefined;
  iconVariant: NonNullable<StarIconProps['variant']>;
  isPending: boolean;
  onClick: () => void;
}

export function useFavoriteButton({ show }: UseFavoriteButtonProps): UseFavoriteButtonResult {
  const [isPending, setIsPending] = useState(false);
  const { id, name, isFavorite } = show;
  const { isGuest } = useSession();
  const router = useRouter();

  const onClick = useCallback((): void => {
    if (isGuest) {
      // Read at click time: the button does not have to follow the address.
      const redirect = router.state.location.href;
      void router.navigate({ to: '/login', search: { redirect } });
      return;
    }

    // The button stays focusable while it waits, so a second press has to be ignored here.
    if (isPending) {
      return;
    }

    setIsPending(true);
    // The task never rejects (D-86): a failure comes back in the result.
    toggleFavorite(id, isFavorite)
      .then((result) => {
        const { kind, text } = getResultToast(result, name);
        showToast(kind, text);
      })
      .finally(() => setIsPending(false));
  }, [id, name, isFavorite, isPending, isGuest, router]);

  return {
    label: `${isGuest ? 'Sign in to favorite' : 'Favorite'} ${name || UNTITLED}`,
    isPressed: isGuest ? undefined : isFavorite,
    iconVariant: isFavorite && !isGuest ? 'filled' : 'outline',
    isPending,
    onClick,
  };
}
