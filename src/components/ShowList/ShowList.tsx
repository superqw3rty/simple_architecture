import type { FC } from 'react';
import type { ShowListItem } from '@/types/show';
import styles from './ShowList.module.scss';
import { ShowCard } from './ShowCard';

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
