import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  type AnyRouter,
} from '@tanstack/react-router';
import { render, waitFor } from '@testing-library/react';
import { createElement, type FC } from 'react';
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

// The app's routes with the same ids ('/', '/favorites', '$'), the same search validation and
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
    createRoute({ getParentRoute: () => rootRoute, path: '$', component: Page }),
  ]);
  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [url] }),
    ...searchSerialization,
  });
}

// renderHook for presenters that read or change the URL. Call cleanup() after each test.
export async function renderHookWithRouter<T>(
  hook: () => T,
  {
    url = '/',
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  }: Options = {},
): Promise<RenderHookWithRouterResult<T>> {
  const result = {} as { current: T };
  let hasRendered = false;
  const Page: FC = () => {
    result.current = hook();
    hasRendered = true;
    return null;
  };

  const router = createTestRouter(Page, url);
  await router.load();

  const { unmount } = render(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RouterProvider, { router }),
    ),
  );
  await waitFor(() => {
    if (!hasRendered) {
      throw new Error(`The route for ${url} has not rendered yet`);
    }
  });

  return { result, router, unmount };
}
