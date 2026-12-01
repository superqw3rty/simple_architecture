import type { FC } from 'react';
import styles from './MainContent.module.scss';
import { useMainContent } from './logic/useMainContent';
import { SearchAnnouncer } from './SearchAnnouncer';
import { ErrorComponent } from './ErrorComponent';
import { EmptyResults } from './EmptyResults';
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
          {hasError && (
            <div className={styles.status}>
              <ErrorComponent onRetry={onRetry} />
            </div>
          )}

          {isLoading && <ResultsSkeleton />}

          {isEmpty && (
            <div className={styles.status}>
              <EmptyResults />
            </div>
          )}

          {results && <Results results={results} />}
        </main>
      )}
    </>
  );
};
