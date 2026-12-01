import { useToasts } from '@/logic/hooks/useToasts';
import type { Toast } from '@/stores/toasts';

interface UseToasterResult {
  toasts: readonly Toast[];
}

export function useToaster(): UseToasterResult {
  return { toasts: useToasts() };
}
