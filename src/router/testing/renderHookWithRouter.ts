import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  type AnyRouter,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render, waitFor } from '@testing-library/react';
import { createElement, type FC } from 'react';

import { parseLoginSearch } from '../utils/parseLoginSearch';
import { parseSearch } from '../utils/parseSearch';
import { searchSerialization } from '../utils/searchSerialization';

interface Options {
  // Where the router starts, e.g. '/?q=murder&page=2'.
  url?: string;
  // Pass one to look into the cache; by default a fresh client without retries.
  queryClient?: QueryClient;
}

interface RenderHookWithRouterResult<T> {
  // The hook's latest return value: it is re-read on every render.
  result: { current: T };
  // Read router.state.location to check where the hook navigated; navigate() inside act().
  router: AnyRouter;
  unmount: () => void;
}

// The app's routes with the same ids ('/', '/favorites', '/login', '$'), the same search validation and
// serialization, but on memory history: tests do not share window.location (D-72). Every route renders
// `Page`, so the hook runs inside whichever route `url` opens and useSearch({ from: '/' })
// works as in the app. renderHookWithRouter.test.ts checks the ids against the app's tree.
export function createTestRouter(Page: FC, url = '/'): AnyRouter {
  const rootRoute = createRootRoute();
  const routeTree = rootRoute.addChildren([
    createRoute({
      getParentRoute: () => rootRoute,
      path: '/',
      validateSearch: parseSearch,
      component: Page,
    }),
    createRoute({ getParentRoute: () => rootRoute, path: '/favorites', component: Page }),
    createRoute({
      getParentRoute: () => rootRoute,
      path: '/login',
      validateSearch: parseLoginSearch,
      component: Page,
    }),
    createRoute({ getParentRoute: () => rootRoute, path: '$', component: Page }),
  ]);
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [url] }),
    ...searchSerialization,
    // jsdom has no window.scrollTo: without this every navigation logs "Not implemented".
    scrollRestoration: () => false,
  });
}

interface RenderWithRouterOptions extends Options {
  // Mount the page as the app's first load does, before any location has resolved.
  // By default the start url is loaded first, as if the page was reached by a navigation.
  isFirstLoad?: boolean;
}

// Renders `Page` (a component that uses the router) on every route. Call cleanup() after each test.
export async function renderWithRouter(
  Page: FC,
  {
    url = '/',
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
    isFirstLoad = false,
  }: RenderWithRouterOptions = {},
): Promise<{ router: AnyRouter; unmount: () => void }> {
  const router = createTestRouter(Page, url);
  if (!isFirstLoad) {
    await router.load();
  }

  const { unmount } = render(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RouterProvider, { router }),
    ),
  );
  return { router, unmount };
}

// renderHook for presenters that read or change the URL. Call cleanup() after each test.
export async function renderHookWithRouter<T>(
  hook: () => T,
  options: Options = {},
): Promise<RenderHookWithRouterResult<T>> {
  const result = {} as { current: T };
  let hasRendered = false;
  const Page: FC = () => {
    result.current = hook();
    hasRendered = true;
    return null;
  };

  const { router, unmount } = await renderWithRouter(Page, options);
  const { url = '/' } = options;
  await waitFor(() => {
    if (!hasRendered) {
      throw new Error(`The route for ${url} has not rendered yet`);
    }
  });

  return { result, router, unmount };
}
