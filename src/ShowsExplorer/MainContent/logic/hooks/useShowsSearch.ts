import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback } from 'react';
import { showQueries } from '@/api';
import type { ShowsPage } from '@/types/show';

interface UseShowsSearchResult {
  // The search term from the URL; empty on the start screen.
  term: string;
  // The page from the server; while another page of the same term loads — the previous one.
  results: ShowsPage | null;
  genre: string | null;
  isIdle: boolean;
  isLoading: boolean;
  isFetching: boolean;
  isSuccess: boolean;
  isError: boolean;
  refetch: UseQueryResult<ShowsPage>['refetch'];
  selectGenre: (genre: string | null) => void;
  changePage: (page: number) => void;
}

// The search is the URL: ?q=&genre=&page= (D-57). Reading it is the query, changing it is
// a navigation: each pick of a genre or a page is a history entry, so Back steps through them.
export function useShowsSearch(): UseShowsSearchResult {
  const { q = '', genre, page = 1 } = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });
  const search = useQuery(showQueries.page({ term: q, genre: genre ?? null, page }));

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

  return {
    term: q,
    results: search.data ?? null,
    genre: genre ?? null,
    isIdle: q.length === 0,
    isLoading: search.isLoading,
    isFetching: search.isFetching,
    isSuccess: search.isSuccess,
    isError: search.isError,
    refetch: search.refetch,
    selectGenre,
    changePage,
  };
}
