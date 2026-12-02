import { useCallback, useRef, type RefObject } from 'react';
import type { ChipProps } from '@/components/ui/Chip';
import type { ShowListItem } from '@/types/show';
import type { ResultsProps } from '../Results';
import { formatPageRange } from './utils/formatPageRange';
import { formatResultsTitle } from '@/pages/ShowsExplorer/MainContent/logic/utils/formatResultsTitle';
import { useSearchUrl } from '@/pages/ShowsExplorer/MainContent/logic/hooks/useSearchUrl';
import { getGenreChips } from './utils/getGenreChips';

interface UseResultsResult {
  title: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  hasGenres: boolean;
  chips: ChipProps[];
  shows: ShowListItem[];
  page: number;
  totalPages: number;
  pageCaption: string;
  changePage: (page: number) => void;
}

// The page comes from the parent, the term, the genre and the way to change them — from the URL.
export function useResults({ results }: ResultsProps): UseResultsResult {
  const { term, genre, selectGenre, changePage: goToPage } = useSearchUrl();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const chips = getGenreChips(results.genres, results.totalAll, genre, selectGenre);

  // Focus to the heading first: a ‹ › button that turns disabled would drop it to <body>.
  const changePage = useCallback(
    (next: number): void => {
      goToPage(next);
      headingRef.current?.focus();
    },
    [goToPage],
  );

  return {
    title: formatResultsTitle(results.total, term),
    headingRef,
    hasGenres: chips.length > 0,
    chips,
    shows: results.items,
    // The server clamps the page, so the response, not the request, says which one this is.
    page: results.page,
    totalPages: results.totalPages,
    pageCaption: formatPageRange(results.page, results.pageSize, results.total),
    changePage,
  };
}
