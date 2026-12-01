import type { FC } from 'react';
import styles from './ShowsExplorer.module.scss';
import { useShowsExplorer } from './logic/useShowsExplorer';
import { Header } from './Header';
import { MainContent } from './MainContent';

export const ShowsExplorer: FC = () => {
  const { isCompact, headingRef, inputRef } = useShowsExplorer();

  return (
    <div className={`container ${styles.explorer}`}>
      {/* The page's h1 for screen readers: the visible titles change with the search. */}
      <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
        Search TV shows
      </h1>

      <Header isCompact={isCompact} inputRef={inputRef} />

      <MainContent />
    </div>
  );
};
