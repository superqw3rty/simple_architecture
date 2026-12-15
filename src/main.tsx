import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { QueryProvider } from './QueryProvider';
import { router } from './router';

import './styles/global.scss';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element #root is missing in index.html');
}

createRoot(root).render(
  <StrictMode>
    <QueryProvider>
      <RouterProvider router={router} />
    </QueryProvider>
  </StrictMode>,
);
