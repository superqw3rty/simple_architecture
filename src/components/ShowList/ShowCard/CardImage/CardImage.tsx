import type { FC } from 'react';

import { StarIcon } from '@/components/ui/StarIcon';
import type { ShowListItem } from '@/types/show';

import { FavoriteButton } from './FavoriteButton';
import { useCardImage } from './logic/useCardImage';

import styles from './CardImage.module.scss';

export interface CardImageProps {
  show: ShowListItem;
}

export const CardImage: FC<CardImageProps> = ({ show }) => {
  const { hasRating, rating, hasPoster, posterUrl } = useCardImage({ show });

  return (
    <div className={styles.imageBlock}>
      {hasRating && (
        <span className={styles.rating}>
          <span className={styles.star}>
            <StarIcon />
          </span>
          <span className={styles.ratingLabel}>Rating </span>
          {rating}
        </span>
      )}
      <FavoriteButton show={show} />
      {hasPoster ? (
        <img
          width={128}
          height={180}
          loading="lazy"
          src={posterUrl}
          alt=""
          className={styles.image}
        />
      ) : (
        <div className={styles.placeholder} aria-hidden="true">
          No poster
        </div>
      )}
    </div>
  );
};
