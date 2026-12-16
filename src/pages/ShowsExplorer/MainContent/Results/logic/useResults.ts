import { type RefObject, useCallback, useRef } from 'react';

import type { ChipProps } from '@/components/ui/Chip';
import { useSearchUrl } from '@/pages/ShowsExplorer/MainContent/logic/hooks/useSearchUrl';
import { formatResultsTitle } from '@/pages/ShowsExplorer/MainContent/logic/utils/formatResultsTitle';
import type { ShowListItem } from '@/types/show';

import type { ResultsProps } from '../Results';
import { formatPageRange } from './utils/formatPageRange';
import { getGenreChips } from './utils/getGenreChips';

interface UseResultsResult {
  title: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  hasGenres: boolean;
  chips: ChipProps[];
  visibleShows: ShowListItem[];
  page: number;
  totalPages: number;
  pageCaption: string;
  onPageChange: (page: number) => void;
}

// The page comes from the parent, the term, the genre and the way to change them — from the URL.
export function useResults({ results }: ResultsProps): UseResultsResult {
  const { term, genre, onGenreChange, onPageChange: navigateToPage } = useSearchUrl();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const chips = getGenreChips(results.genres, results.totalAll, genre, onGenreChange);

  // Focus to the heading first: a ‹ › button that turns disabled would drop it to <body>.
  const onPageChange = useCallback(
    (next: number): void => {
      navigateToPage(next);
      headingRef.current?.focus();
    },
    [navigateToPage],
  );

  return {
    title: formatResultsTitle(results.total, term),
    headingRef,
    hasGenres: chips.length > 0,
    chips,
    visibleShows: results.items,
    page: results.page,
    totalPages: results.totalPages,
    pageCaption: formatPageRange(results.page, results.pageSize, results.total),
    onPageChange,
  };
}
