import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { showQueries } from '@/api';
import type { ShowsPage } from '@/types/show';

import type { SearchState } from '../../types';
import { getSearchState } from '../utils/getSearchState';
import { useSearchUrl } from './useSearchUrl';

interface UseShowsSearchResult extends ReturnType<typeof useSearchUrl> {
  state: SearchState;
  results: ShowsPage | null;
  isFetching: boolean;
  refetch: UseQueryResult<ShowsPage>['refetch'];
}

export function useShowsSearch(): UseShowsSearchResult {
  const url = useSearchUrl();
  const { term, genre, page } = url;
  const search = useQuery(showQueries.page({ term, genre, page }));
  const results = search.data ?? null;

  return {
    ...url,
    state: getSearchState({ term, status: search.status, count: results?.totalAll ?? null }),
    results,
    isFetching: search.isFetching,
    refetch: search.refetch,
  };
}
