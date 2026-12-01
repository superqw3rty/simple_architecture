import type { FC } from 'react';
import { TopBar } from '@/components/TopBar';
import styles from './Favorites.module.scss';
import { useFavorites } from './logic/useFavorites';
import { BackLink } from './BackLink';

export const Favorites: FC = () => {
  const { headingRef } = useFavorites();

  return (
    <div className={`container ${styles.page}`}>
      <TopBar />

      <main className={styles.content}>
        <div className={styles.heading}>
          <BackLink />
          <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
            Your favorites
          </h1>
        </div>
      </main>
    </div>
  );
};
