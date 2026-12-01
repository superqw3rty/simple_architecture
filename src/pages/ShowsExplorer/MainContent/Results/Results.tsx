import type { FC } from 'react';
import type { ShowsPage } from '@/types/show';
import { Pagination } from './Pagination';
import styles from './Results.module.scss';
import { useResults } from './logic/useResults';
import { GenreChips } from './GenreChips';
import { ShowList } from '@/components/ShowList';

export interface ResultsProps {
  // The parent renders Results only when the search found shows: the page is never empty here.
  results: ShowsPage;
}

export const Results: FC<ResultsProps> = ({ results }) => {
  const { title, headingRef, hasGenres, chips, shows, page, totalPages, pageCaption, changePage } =
    useResults({ results });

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
