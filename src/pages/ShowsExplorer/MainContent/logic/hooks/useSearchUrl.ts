import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback } from 'react';

interface UseSearchUrlResult {
  // The search term from the URL; empty on the start screen.
  term: string;
  genre: string | null;
  page: number;
  onGenreChange: (genre: string | null) => void;
  onPageChange: (page: number) => void;
}

export function useSearchUrl(): UseSearchUrlResult {
  const { q = '', genre, page = 1 } = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });

  // Another genre changes the number of pages: start from the first one.
  const onGenreChange = useCallback(
    (next: string | null): void =>
      void navigate({ search: (prev) => ({ ...prev, genre: next ?? undefined, page: undefined }) }),
    [navigate],
  );
  // Page 1 is the default: it stays out of the URL.
  const onPageChange = useCallback(
    (next: number): void =>
      void navigate({ search: (prev) => ({ ...prev, page: next > 1 ? next : undefined }) }),
    [navigate],
  );

  return { term: q, genre: genre ?? null, page, onGenreChange, onPageChange };
}
