import type { FC } from 'react';
import { Outlet } from '@tanstack/react-router';
import { Toaster } from './Toaster';

export const AppLayout: FC = () => (
  <>
    <Outlet />
    <Toaster />
  </>
);
