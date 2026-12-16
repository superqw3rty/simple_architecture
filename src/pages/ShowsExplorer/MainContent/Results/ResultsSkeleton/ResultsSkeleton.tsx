import type { FC } from 'react';

import { ShowListSkeleton } from '@/components/ShowList';
import { Skeleton } from '@/components/ui/Skeleton';

import { GenreChipsSkeleton } from '../GenreChips';

import styles from './ResultsSkeleton.module.scss';

const TITLE_WIDTH = 240;

export const ResultsSkeleton: FC = () => (
  <>
    <div className={styles.title} aria-hidden="true">
      <Skeleton width={TITLE_WIDTH} height="1lh" shape="text" />
    </div>
    <GenreChipsSkeleton />
    <ShowListSkeleton />
  </>
);
