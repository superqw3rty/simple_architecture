import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback } from 'react';

interface UseSearchUrlResult {
  // The search term from the URL; empty on the start screen.
  term: string;
  genre: string | null;
  page: number;
  selectGenre: (genre: string | null) => void;
  changePage: (page: number) => void;
}

// The search is the URL: ?q=&genre=&page= (D-57). Any block reads it here instead of getting it
// through props; changing it is a navigation: each pick is a history entry, so Back steps through.
export function useSearchUrl(): UseSearchUrlResult {
  const { q = '', genre, page = 1 } = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });

  // Another genre changes the number of pages: start from the first one.
  const selectGenre = useCallback(
    (next: string | null): void =>
      void navigate({ search: (prev) => ({ ...prev, genre: next ?? undefined, page: undefined }) }),
    [navigate],
  );
  // Page 1 is the default: it stays out of the URL.
  const changePage = useCallback(
    (next: number): void =>
      void navigate({ search: (prev) => ({ ...prev, page: next > 1 ? next : undefined }) }),
    [navigate],
  );

  return { term: q, genre: genre ?? null, page, selectGenre, changePage };
}
