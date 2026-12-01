import type { FC } from 'react';
import styles from './SearchStatus.module.scss';
import { ErrorComponent } from './ErrorComponent';
import { EmptyResults } from './EmptyResults';

export interface SearchStatusProps {
  hasError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
}

export const SearchStatus: FC<SearchStatusProps> = ({ hasError, isEmpty, onRetry }) => (
  <>
    {hasError && (
      <div className={styles.status}>
        <ErrorComponent onRetry={onRetry} />
      </div>
    )}

    {isEmpty && (
      <div className={styles.status}>
        <EmptyResults />
      </div>
    )}
  </>
);
