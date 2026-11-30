import type { FC } from 'react';
import { Outlet } from '@tanstack/react-router';

// The root route: pages render in its <Outlet />. Each page draws its own TopBar,
// because the search page puts its field inside the bar.
export const AppLayout: FC = () => <Outlet />;
