import type { FC } from 'react';
import { Outlet } from '@tanstack/react-router';
import { Toaster } from './Toaster';

// The root route: pages render in its <Outlet />. Each page draws its own TopBar,
// because the search page puts its field inside the bar. The Toaster is over all of them.
export const AppLayout: FC = () => (
  <>
    <Outlet />
    <Toaster />
  </>
);
