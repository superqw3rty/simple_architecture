import type { FC } from 'react';
import type { ShowListItem } from '@/types/show';
import { Eyebrow } from '@/components/ui/Eyebrow';
import styles from './ShowCard.module.scss';
import { useShowCard } from './logic/useShowCard';
import { CardImage } from './CardImage';

export interface ShowCardProps {
  show: ShowListItem;
}

export const ShowCard: FC<ShowCardProps> = ({ show }) => {
  const { title, meta, hasMeta, hasGenres, hasSummary } = useShowCard({ show });

  return (
    <div className={`container ${styles.card}`}>
      <div className={styles.infoBlock}>
        <CardImage show={show} />
        <div className={`container ${styles.info}`}>
          {hasMeta && <Eyebrow eyebrow={meta} size="small" />}
          <h3 className={styles.title}>{title}</h3>
          {hasGenres && (
            <ul className={styles.tags} role="list">
              {show.genres.map((genre) => (
                <li key={genre} className={styles.tag}>
                  {genre}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {hasSummary && <p className={styles.description}>{show.summary}</p>}
    </div>
  );
};
