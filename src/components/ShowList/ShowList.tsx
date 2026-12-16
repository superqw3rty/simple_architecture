import type { FC } from 'react';

import type { ShowListItem } from '@/types/show';

import { ShowCard } from './ShowCard';

import styles from './ShowList.module.scss';

interface ShowListProps {
  shows: ShowListItem[];
}

export const ShowList: FC<ShowListProps> = ({ shows }) => (
  <ul className={styles.showList} role="list">
    {shows.map((show) => (
      <li key={show.id} className={styles.item}>
        <ShowCard show={show} />
      </li>
    ))}
  </ul>
);
