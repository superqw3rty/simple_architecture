import { useSyncExternalStore } from 'react';

import { getSnapshot, subscribe, type Toast } from '@/stores/toasts';

// The queue lives outside React (@/stores/toasts); this hook re-renders the component when it changes.
export function useToasts(): readonly Toast[] {
  return useSyncExternalStore(subscribe, getSnapshot);
}
