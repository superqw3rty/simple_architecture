import type { FC } from 'react';

import { useToaster } from './logic/useToaster';
import { Toast } from './Toast';

import styles from './Toaster.module.scss';

// The region is always in the page and only its content changes: that is how a screen reader
// notices a new message (docs/ai/accessibility.md).
export const Toaster: FC = () => {
  const { toasts } = useToaster();

  return (
    <div className={styles.toaster} role="status">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
};
