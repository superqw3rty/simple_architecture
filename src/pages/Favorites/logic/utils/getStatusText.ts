import { LIST_STATE } from '@/constants/listState';
import type { ListState } from '@/types/listState';

import { EMPTY_TITLE, ERROR_DESCRIPTION, ERROR_TITLE } from '../../constants';
import { formatFavoritesCount } from './formatFavoritesCount';

// The text of the page's live region: every state but loading is said out loud when it comes.
export function getStatusText(state: ListState, count: number): string {
  switch (state) {
    case LIST_STATE.loading:
      return '';
    case LIST_STATE.error:
      return `${ERROR_TITLE}. ${ERROR_DESCRIPTION}`;
    case LIST_STATE.empty:
      return EMPTY_TITLE;
    case LIST_STATE.list:
      return formatFavoritesCount(count);
  }
}
