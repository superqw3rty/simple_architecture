import { SEARCH_STATE } from '../../constants';
import type { SearchState } from '../../types';

interface SearchQuery {
  term: string;
  // TanStack Query's status of the search request.
  status: 'pending' | 'error' | 'success';
  // How many shows the last answer has; null while there is no answer to show.
  count: number | null;
}

// The last answer stays on screen when a background refetch fails: the error is only for a search
// with nothing to show. A retry after it is pending again, so it shows the skeleton.
export function getSearchState({ term, status, count }: SearchQuery): SearchState {
  if (term.length === 0) {
    return SEARCH_STATE.idle;
  }
  if (count === null) {
    return status === 'error' ? SEARCH_STATE.error : SEARCH_STATE.loading;
  }
  return count > 0 ? SEARCH_STATE.list : SEARCH_STATE.empty;
}
