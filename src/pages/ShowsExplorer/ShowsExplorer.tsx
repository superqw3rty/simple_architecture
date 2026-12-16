import type { FC } from 'react';

import { Header } from './Header';
import { useShowsExplorer } from './logic/useShowsExplorer';
import { MainContent } from './MainContent';

import styles from './ShowsExplorer.module.scss';

export const ShowsExplorer: FC = () => {
  const { isCompact, headingRef, inputRef } = useShowsExplorer();

  return (
    <>
      {/* The page's h1 for screen readers: the visible titles change with the search. */}
      <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
        Search TV shows
      </h1>

      <Header isCompact={isCompact} inputRef={inputRef} />

      <MainContent />
    </>
  );
};
