import type { FC } from 'react';

import { SEARCH_STATE } from './constants';
import { useMainContent } from './logic/useMainContent';
import { Results, ResultsSkeleton } from './Results';
import { SearchAnnouncer } from './SearchAnnouncer';
import { SearchStatus } from './SearchStatus';

import styles from './MainContent.module.scss';

export const MainContent: FC = () => {
  const { mainRef, state, results, isBusy, onRetry } = useMainContent();

  return (
    <>
      <SearchAnnouncer />

      {state !== SEARCH_STATE.idle && (
        <main
          ref={mainRef}
          tabIndex={-1}
          className={`container ${styles.mainContent}`}
          aria-busy={isBusy}
        >
          <SearchStatus state={state} onRetry={onRetry} />

          {state === SEARCH_STATE.loading && <ResultsSkeleton />}

          {results && <Results results={results} />}
        </main>
      )}
    </>
  );
};
