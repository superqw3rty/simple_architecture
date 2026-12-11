import type { FC } from 'react';
import type { ShowListItem } from '@/types/show';
import { StarIcon } from '@/components/ui/StarIcon';
import styles from './FavoriteButton.module.scss';
import { useFavoriteButton } from './logic/useFavoriteButton';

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
