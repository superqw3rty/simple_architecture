import { ERROR_DESCRIPTION, ERROR_TITLE } from '@/pages/ShowsExplorer/MainContent/constants';
import { SEARCH_STATE } from '@/pages/ShowsExplorer/MainContent/constants';
import { formatEmptyTitle } from '@/pages/ShowsExplorer/MainContent/logic/utils/formatEmptyTitle';
import { formatResultsTitle } from '@/pages/ShowsExplorer/MainContent/logic/utils/formatResultsTitle';
import type { SearchState } from '@/pages/ShowsExplorer/MainContent/types';

interface AnnouncedSearch {
  term: string;
  state: SearchState;
  count: number;
}

export function getAnnouncement({ term, state, count }: AnnouncedSearch): string {
  switch (state) {
    case SEARCH_STATE.idle:
      return '';
    case SEARCH_STATE.loading:
      return `Searching for “${term}”…`;
    case SEARCH_STATE.error:
      return `${ERROR_TITLE}. ${ERROR_DESCRIPTION}`;
    case SEARCH_STATE.empty:
      return formatEmptyTitle(term);
    case SEARCH_STATE.list:
      return formatResultsTitle(count, term);
  }
}
