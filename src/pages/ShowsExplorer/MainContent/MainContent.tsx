import type { FC } from 'react';
import styles from './MainContent.module.scss';
import { useMainContent } from './logic/useMainContent';
import { SearchAnnouncer } from './SearchAnnouncer';
import { SearchStatus } from './SearchStatus';
import { Results, ResultsSkeleton } from './Results';

export const MainContent: FC = () => {
  const { mainRef, results, isIdle, isLoading, isBusy, hasError, isEmpty, onRetry } =
    useMainContent();

  return (
    <>
      <SearchAnnouncer />

      {!isIdle && (
        <main
          ref={mainRef}
          tabIndex={-1}
          className={`container ${styles.mainContent}`}
          aria-busy={isBusy}
        >
          <SearchStatus hasError={hasError} isEmpty={isEmpty} onRetry={onRetry} />

          {isLoading && <ResultsSkeleton />}

          {results && <Results results={results} />}
        </main>
      )}
    </>
  );
};
