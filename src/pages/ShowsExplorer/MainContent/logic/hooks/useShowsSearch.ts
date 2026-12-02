import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { showQueries } from '@/api';
import type { ShowsPage } from '@/types/show';
import { useSearchUrl } from './useSearchUrl';

interface UseShowsSearchResult extends ReturnType<typeof useSearchUrl> {
  // The page from the server; while another page of the same term loads — the previous one.
  results: ShowsPage | null;
  isIdle: boolean;
  isLoading: boolean;
  isFetching: boolean;
  isSuccess: boolean;
  isError: boolean;
  refetch: UseQueryResult<ShowsPage>['refetch'];
}

export function useShowsSearch(): UseShowsSearchResult {
  const url = useSearchUrl();
  const { term, genre, page } = url;
  const search = useQuery(showQueries.page({ term, genre, page }));

  return {
    ...url,
    results: search.data ?? null,
    isIdle: term.length === 0,
    isLoading: search.isLoading,
    isFetching: search.isFetching,
    isSuccess: search.isSuccess,
    isError: search.isError,
    refetch: search.refetch,
  };
}
