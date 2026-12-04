import type { FC } from 'react';
import { Outlet } from '@tanstack/react-router';
import styles from './AppLayout.module.scss';
import { Toaster } from './Toaster';

export const AppLayout: FC = () => (
  <>
    <div className={`container ${styles.page}`}>
      <Outlet />
    </div>
    <Toaster />
  </>
);
