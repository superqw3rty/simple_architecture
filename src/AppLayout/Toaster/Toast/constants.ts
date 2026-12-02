import type { Toast } from '@/stores/toasts';

// How long a toast stays: an error is read more carefully than a confirmation.
export const AUTO_HIDE_MS: Record<Toast['kind'], number> = {
  added: 4000,
  removed: 4000,
  error: 6000,
};
