import { SEARCH_STATE } from '../../constants';
import type { SearchState } from '../../types';

interface SearchQuery {
  term: string;
  // TanStack Query's status of the search request.
  status: 'pending' | 'error' | 'success';
  count: number;
}

// A retry after an error is pending again, so it shows the skeleton, not the old error.
export function getSearchState({ term, status, count }: SearchQuery): SearchState {
  if (term.length === 0) {
    return SEARCH_STATE.idle;
  }
  if (status === 'pending') {
    return SEARCH_STATE.loading;
  }
  if (status === 'error') {
    return SEARCH_STATE.error;
  }
  return count > 0 ? SEARCH_STATE.list : SEARCH_STATE.empty;
}
