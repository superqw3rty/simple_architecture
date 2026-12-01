import type { FC } from 'react';
import type { ShowsPage } from '@/types/show';
import { Pagination } from './Pagination';
import styles from './Results.module.scss';
import { useResults } from './logic/useResults';
import { GenreChips } from './GenreChips';
import { ShowList } from '@/components/ShowList';

export interface ResultsProps {
  term: string;
  results: ShowsPage;
  genre: string | null;
  onGenreChange: (genre: string | null) => void;
  onPageChange: (page: number) => void;
}

export const Results: FC<ResultsProps> = ({
  term,
  results,
  genre,
  onGenreChange,
  onPageChange,
}) => {
  const { title, headingRef, hasGenres, chips, shows, page, totalPages, pageCaption, changePage } =
    useResults({ term, results, genre, onGenreChange, onPageChange });

  return (
    <>
      <div className={styles.heading}>
        <h2 ref={headingRef} tabIndex={-1} className={styles.title} aria-live="polite">
          {title}
        </h2>
        {hasGenres && <p className={styles.hint}>Pick a genre to narrow it down</p>}
      </div>
      {hasGenres && <GenreChips chips={chips} />}
      <ShowList shows={shows} />
      <Pagination page={page} totalPages={totalPages} caption={pageCaption} onChange={changePage} />
    </>
  );
};
