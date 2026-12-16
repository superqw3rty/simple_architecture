import type { FC } from 'react';

import { StarIcon } from '@/components/ui/StarIcon';

import { useToast } from './logic/useToast';
import type { ToastData } from './types';

import styles from './Toast.module.scss';

export interface ToastProps {
  toast: ToastData;
}

export const Toast: FC<ToastProps> = (props) => {
  const { kind, text } = useToast(props);

  return (
    <div className={styles.toast} data-kind={kind}>
      <span className={styles.icon} aria-hidden="true">
        {kind === 'added' && <StarIcon size={24} />}
        {kind === 'removed' && <StarIcon size={24} variant="outline" />}
        {kind === 'error' && <span className={styles.mark}>!</span>}
      </span>
      <p className={styles.text}>{text}</p>
    </div>
  );
};
