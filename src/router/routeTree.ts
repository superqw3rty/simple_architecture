import { createRootRoute, createRoute, redirect } from '@tanstack/react-router';

import { AppLayout } from '@/AppLayout';
import { Favorites } from '@/pages/Favorites';
import { Login } from '@/pages/Login';
import { ShowsExplorer } from '@/pages/ShowsExplorer';

import { parseLoginSearch } from './utils/parseLoginSearch';
import { parseSearch } from './utils/parseSearch';

// The frame shared by every page: AppLayout renders the current page in its <Outlet />.
const rootRoute = createRootRoute({ component: AppLayout });

// '/' — search. The search lives in the URL so that "Back" from favorites restores it (D-57).
const searchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: parseSearch,
  component: ShowsExplorer,
});

const favoritesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/favorites',
  component: Favorites,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: parseLoginSearch,
  component: Login,
});

// Any other address (a typo, an old link) opens the search instead of an empty frame.
const fallbackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '$',
  beforeLoad: () => {
    throw redirect({ to: '/', replace: true });
  },
});

export const routeTree = rootRoute.addChildren([
  searchRoute,
  favoritesRoute,
  loginRoute,
  fallbackRoute,
]);
