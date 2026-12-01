import type { FC } from 'react';
import { ShowList, ShowListSkeleton } from '@/components/ShowList';
import { TopBar } from '@/components/TopBar';
import styles from './Favorites.module.scss';
import { BackLink } from './BackLink';
import { FavoritesStatus } from './FavoritesStatus';
import { useFavorites } from './logic/useFavorites';

export const Favorites: FC = () => {
  const { mainRef, headingRef, state, shows, countLabel, onRetry } = useFavorites();

  return (
    <div className={`container ${styles.page}`}>
      <TopBar />

      <main
        ref={mainRef}
        tabIndex={-1}
        className={`container ${styles.content}`}
        aria-busy={state === 'loading'}
      >
        <div className={styles.heading}>
          <BackLink />
          <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
            Your favorites
          </h1>
          {state === 'list' && (
            <p className={styles.count} aria-live="polite">
              {countLabel}
            </p>
          )}
        </div>

        {state === 'loading' && <ShowListSkeleton />}
        <FavoritesStatus state={state} onRetry={onRetry} />
        {state === 'list' && <ShowList shows={shows} />}
      </main>
    </div>
  );
};
