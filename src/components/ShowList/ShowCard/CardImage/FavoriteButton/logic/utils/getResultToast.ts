import { TOGGLE_FAVORITE_ERROR, type ToggleFavoriteResult } from '@/logic/tasks/toggleFavorite';
import { FAILURE_TEXT, LIMIT_TEXT, UNTITLED } from '../../constants';
import type { ToastContent } from '../../types';

// What the task says after the toggle: the show is a favorite now, it is not, or why nothing changed.
// A full list is not a glitch: it gets its own text with the way out.
export function getResultToast(
  { isFavorite, error }: ToggleFavoriteResult,
  name: string,
): ToastContent {
  if (error !== null) {
    return {
      kind: 'error',
      text: error === TOGGLE_FAVORITE_ERROR.limit ? LIMIT_TEXT : FAILURE_TEXT,
    };
  }

  const title = `“${name || UNTITLED}”`;

  return isFavorite
    ? { kind: 'added', text: `Added ${title} to favorites` }
    : { kind: 'removed', text: `Removed ${title} from favorites` };
}
