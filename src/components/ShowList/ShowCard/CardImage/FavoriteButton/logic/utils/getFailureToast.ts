import { ApiError } from '@/api';
import type { ToastKind } from '@/stores/toasts';
import { FAILURE_TEXT, LIMIT_TEXT } from '../../constants';

interface ToastContent {
  kind: ToastKind;
  text: string;
}

const LIMIT_STATUS = 409;

// The server answers 409 when the list is full: that is not a glitch, there is a way out.
export function getFailureToast(error: unknown): ToastContent {
  const isLimit = error instanceof ApiError && error.status === LIMIT_STATUS;

  return { kind: 'error', text: isLimit ? LIMIT_TEXT : FAILURE_TEXT };
}
