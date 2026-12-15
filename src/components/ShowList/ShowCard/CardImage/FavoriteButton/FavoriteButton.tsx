import type { FC } from 'react';

import { StarIcon } from '@/components/ui/StarIcon';
import type { ShowListItem } from '@/types/show';

import { useFavoriteButton } from './logic/useFavoriteButton';

import styles from './FavoriteButton.module.scss';

interface FavoriteButtonProps {
  show: ShowListItem;
}

export const FavoriteButton: FC<FavoriteButtonProps> = ({ show }) => {
  const { label, isPressed, iconVariant, isPending, onClick } = useFavoriteButton({ show });

  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      aria-pressed={isPressed}
      aria-busy={isPending}
      onClick={onClick}
      disabled={isPending}
    >
      <StarIcon size={24} variant={iconVariant} />
    </button>
  );
};
