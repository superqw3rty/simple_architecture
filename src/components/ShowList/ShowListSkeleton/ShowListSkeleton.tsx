import type { FC } from 'react';

import { ShowCardSkeleton } from '../ShowCard';
import { SKELETON_KEYS } from './constants';

import styles from './ShowListSkeleton.module.scss';

export const ShowListSkeleton: FC = () => (
  <div className={styles.showList} aria-hidden="true">
    {SKELETON_KEYS.map((key) => (
      <ShowCardSkeleton key={key} />
    ))}
  </div>
);
