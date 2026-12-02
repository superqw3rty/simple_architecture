import { UNTITLED } from '../../constants';
import type { ToastContent } from '../../types';

// What the server says about the show after the toggle: it is a favorite now, or it is not.
export function getResultToast(isFavorite: boolean, name: string): ToastContent {
  const title = `“${name || UNTITLED}”`;

  return isFavorite
    ? { kind: 'added', text: `Added ${title} to favorites` }
    : { kind: 'removed', text: `Removed ${title} from favorites` };
}
