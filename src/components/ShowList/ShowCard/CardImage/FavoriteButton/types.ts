import type { Toast } from '@/stores/toasts';

export type ToastContent = Pick<Toast, 'kind' | 'text'>;
