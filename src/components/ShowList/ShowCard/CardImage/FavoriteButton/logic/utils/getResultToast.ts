import type { ToastKind } from '@/stores/toasts';
import { UNTITLED } from '../../constants';

interface ToastContent {
  kind: ToastKind;
  text: string;
}

// What the server says about the show after the toggle: it is a favorite now, or it is not.
export function getResultToast(isFavorite: boolean, name: string): ToastContent {
  const title = `“${name || UNTITLED}”`;

  return isFavorite
    ? { kind: 'added', text: `Added ${title} to favorites` }
    : { kind: 'removed', text: `Removed ${title} from favorites` };
}
