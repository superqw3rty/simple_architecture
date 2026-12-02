import type { FC } from 'react';
import type { ListState } from '@/types/listState';
import styles from './SearchStatus.module.scss';
import { ErrorComponent } from './ErrorComponent';
import { EmptyResults } from './EmptyResults';
import { LIST_STATE } from '@/constants/listState';

interface SearchStatusProps {
  state: ListState;
  onRetry: () => void;
}

export const SearchStatus: FC<SearchStatusProps> = ({ state, onRetry }) => (
  <>
    {state === LIST_STATE.error && (
      <div className={styles.status}>
        <ErrorComponent onRetry={onRetry} />
      </div>
    )}

    {state === LIST_STATE.empty && (
      <div className={styles.status}>
        <EmptyResults />
      </div>
    )}
  </>
);
