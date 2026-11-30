import type { FC } from 'react';
import styles from './ShowsExplorer.module.scss';
import { useShowsExplorer } from './logic/useShowsExplorer';
import { Header } from './Header';
import { MainContent } from './MainContent';

export const ShowsExplorer: FC = () => {
  const { isCompact, inputRef } = useShowsExplorer();

  return (
    <div className={`container ${styles.explorer}`}>
      <Header isCompact={isCompact} inputRef={inputRef} />

      <MainContent />
    </div>
  );
};
