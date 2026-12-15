import type { ToggleFavoriteError, ToggleFavoriteResult } from '@/logic/tasks/toggleFavorite';

import { FAILURE_TEXT, LIMIT_TEXT, SIGNED_OUT_TEXT, UNTITLED } from '../../constants';
import type { ToastContent } from '../../types';

// A full list and a lost sign-in are not glitches: each gets its own text with the way out.
const ERROR_TEXT: Record<ToggleFavoriteError, string> = {
  limit: LIMIT_TEXT,
  signedOut: SIGNED_OUT_TEXT,
  failed: FAILURE_TEXT,
};

// What the task says after the toggle: the show is a favorite now, it is not, or why nothing changed.
export function getResultToast(
  { isFavorite, error }: ToggleFavoriteResult,
  name: string,
): ToastContent {
  if (error !== null) {
    return { kind: 'error', text: ERROR_TEXT[error] };
  }

  const title = `“${name || UNTITLED}”`;

  return isFavorite
    ? { kind: 'added', text: `Added ${title} to favorites` }
    : { kind: 'removed', text: `Removed ${title} from favorites` };
}
