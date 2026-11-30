import type { FC } from 'react';
import { Outlet } from '@tanstack/react-router';

// The frame of every page (route '__root__'). Step 8 adds the top bar here, step 9 the toasts.
export const AppLayout: FC = () => <Outlet />;
