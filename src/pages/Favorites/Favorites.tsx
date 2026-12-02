import type { FC } from 'react';
import { ShowList, ShowListSkeleton } from '@/components/ShowList';
import { TopBar } from '@/components/TopBar';
import styles from './Favorites.module.scss';
import { BackLink } from './BackLink';
import { FavoritesStatus } from './FavoritesStatus';
import { useFavorites } from './logic/useFavorites';
import { LIST_STATE } from '@/constants/listState';

export const Favorites: FC = () => {
  const { mainRef, headingRef, state, shows, statusText, isStatusHidden, onRetry } = useFavorites();

  return (
    <div className={`container ${styles.page}`}>
      <TopBar />

      <main
        ref={mainRef}
        tabIndex={-1}
        className={`container ${styles.content}`}
        aria-busy={state === LIST_STATE.loading}
      >
        <div className={styles.heading}>
          <BackLink />
          <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
            Your favorites
          </h1>
          <p className={styles.status} data-hidden={isStatusHidden} aria-live="polite">
            {statusText}
          </p>
        </div>

        {state === LIST_STATE.loading && <ShowListSkeleton />}
        <FavoritesStatus state={state} onRetry={onRetry} />
        {state === LIST_STATE.list && <ShowList shows={shows} />}
      </main>
    </div>
  );
};
