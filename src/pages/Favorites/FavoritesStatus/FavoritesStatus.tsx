import type { FC } from 'react';
import { StatusMessage } from '@/components/StatusMessage';
import {
  EMPTY_DESCRIPTION,
  EMPTY_TITLE,
  ERROR_DESCRIPTION,
  ERROR_TITLE,
} from '@/pages/Favorites/constants';
import type { FavoritesState } from '@/pages/Favorites/types';
import styles from './FavoritesStatus.module.scss';
import { useFavoritesStatus } from './logic/useFavoritesStatus';

export interface FavoritesStatusProps {
  state: FavoritesState;
  onRetry: () => void;
}

export const FavoritesStatus: FC<FavoritesStatusProps> = (props) => {
  const { hasError, isEmpty, onFindShows } = useFavoritesStatus(props);

  return (
    <>
      {hasError && (
        <div className={styles.status}>
          <StatusMessage
            tone="danger"
            symbol="!"
            title={ERROR_TITLE}
            description={ERROR_DESCRIPTION}
            actionLabel="Try again"
            onAction={props.onRetry}
          />
        </div>
      )}

      {isEmpty && (
        <div className={styles.status}>
          <StatusMessage
            symbol="☆"
            title={EMPTY_TITLE}
            description={EMPTY_DESCRIPTION}
            actionLabel="Find shows"
            onAction={onFindShows}
          />
        </div>
      )}
    </>
  );
};
