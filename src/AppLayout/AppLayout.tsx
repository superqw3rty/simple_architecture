import { Outlet } from '@tanstack/react-router';
import type { FC } from 'react';

import { Toaster } from './Toaster';

import styles from './AppLayout.module.scss';

export const AppLayout: FC = () => (
  <>
    <div className={`container ${styles.page}`}>
      <Outlet />
    </div>
    <Toaster />
  </>
);
