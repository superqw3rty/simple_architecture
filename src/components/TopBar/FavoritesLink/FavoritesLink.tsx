import type { FC } from 'react';
import { Link } from '@tanstack/react-router';
import { StarIcon } from '@/components/ui/StarIcon';
import styles from './FavoritesLink.module.scss';

interface FavoritesLinkProps {
  // From which screen the label shows; narrower, it is only read by a screen reader.
  labelFrom: 'tablet' | 'desktop';
}

// The router sets aria-current="page" on /favorites; the active style hangs on that attribute.
export const FavoritesLink: FC<FavoritesLinkProps> = ({ labelFrom }) => (
  <Link to="/favorites" className={styles.link} data-label-from={labelFrom}>
    <span className={styles.icon}>
      <StarIcon size={16} />
    </span>
    <span className={styles.label}>Favorites</span>
  </Link>
);
