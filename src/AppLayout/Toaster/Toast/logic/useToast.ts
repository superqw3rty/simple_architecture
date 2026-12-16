import { useEffect } from 'react';

import { dismissToast } from '@/stores/toasts';

import { AUTO_HIDE_MS } from '../constants';
import type { ToastProps } from '../Toast';

interface UseToastResult {
  kind: ToastProps['toast']['kind'];
  text: string;
}

// The toast hides itself: the timer starts when it appears and stops if it goes away earlier.
export function useToast({ toast }: ToastProps): UseToastResult {
  const { id, kind, text } = toast;

  useEffect(() => {
    const timer = setTimeout(() => dismissToast(id), AUTO_HIDE_MS[kind]);
    return (): void => clearTimeout(timer);
  }, [id, kind]);

  return { kind, text };
}
