import type { FC } from 'react';
import { Link } from '@tanstack/react-router';
import { StarIcon } from '@/components/ui/StarIcon';
import styles from './FavoritesLink.module.scss';
import { useFavoritesLink } from './logic/useFavoritesLink';

interface FavoritesLinkProps {
  labelFrom: 'tablet' | 'desktop';
}

export const FavoritesLink: FC<FavoritesLinkProps> = ({ labelFrom }) => {
  const { hasCount, count } = useFavoritesLink();

  return (
    <Link to="/favorites" className={styles.link} data-label-from={labelFrom}>
      <span className={styles.icon}>
        <StarIcon size={16} />
      </span>
      <span className={styles.label}>Favorites</span>
      {hasCount && (
        <span className={styles.badge}>
          {count}
          <span className={styles.saved}> saved</span>
        </span>
      )}
    </Link>
  );
};
