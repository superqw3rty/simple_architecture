import type { FC } from 'react';
import type { ShowsPage } from '@/types/show';
import { Pagination } from './Pagination';
import styles from './Results.module.scss';
import { useResults } from './logic/useResults';
import { GenreChips } from './GenreChips';
import { ShowList } from '@/components/ShowList';

export interface ResultsProps {
  results: ShowsPage;
}

export const Results: FC<ResultsProps> = ({ results }) => {
  const {
    title,
    headingRef,
    hasGenres,
    chips,
    visibleShows,
    page,
    totalPages,
    pageCaption,
    onPageChange,
  } = useResults({ results });

  return (
    <>
      <div className={styles.heading}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.title} aria-live="polite">
          {title}
        </h2>
        {hasGenres && <p className={styles.hint}>Pick a genre to narrow it down</p>}
      </div>
      {hasGenres && <GenreChips chips={chips} />}
      <ShowList shows={visibleShows} />
      <Pagination
        page={page}
        totalPages={totalPages}
        caption={pageCaption}
        onChange={onPageChange}
      />
    </>
  );
};
