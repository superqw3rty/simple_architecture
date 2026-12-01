import type { Toast } from '@/stores/toasts';

// The data of one toast, as the store keeps it. The view takes the type from here: it must not import the store.
export type ToastData = Toast;
