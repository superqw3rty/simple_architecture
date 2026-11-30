import type { FC } from 'react';
import { TopBar } from '@/components/TopBar';
import styles from './FavoritesPage.module.scss';
import { useFavoritesPage } from './logic/useFavoritesPage';
import { BackLink } from './BackLink';

export const FavoritesPage: FC = () => {
  const { headingRef } = useFavoritesPage();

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
