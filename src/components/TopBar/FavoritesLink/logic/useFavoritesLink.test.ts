import { QueryClient } from '@tanstack/react-query';
import { cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { favoriteQueries } from '@/api';
import { renderHookWithRouter } from '@/router/testing';

import { useFavoritesLink } from './useFavoritesLink';

afterEach(cleanup);

const stubFavorites = (respond: () => Response): void => {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => Promise.resolve(respond())),
  );
};

describe('useFavoritesLink', () => {
  it('has no number until the server has answered', async () => {
    stubFavorites(() => Response.json({ items: [], count: 3 }));

    const { result } = await renderHookWithRouter(useFavoritesLink);

    expect(result.current).toEqual({ hasCount: false, count: 0 });
    await waitFor(() => expect(result.current.hasCount).toBe(true));
  });

  it('reports how many favorites the server counted', async () => {
    stubFavorites(() => Response.json({ items: [], count: 3 }));

    const { result } = await renderHookWithRouter(useFavoritesLink);

    await waitFor(() => expect(result.current).toEqual({ hasCount: true, count: 3 }));
  });

  it('has no badge for an empty list', async () => {
    stubFavorites(() => Response.json({ items: [], count: 0 }));

    const queryClient = new QueryClient();

    const { result } = await renderHookWithRouter(useFavoritesLink, { queryClient });

    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(queryClient.getQueryData(favoriteQueries.list().queryKey)).toBeDefined();
    expect(result.current).toEqual({ hasCount: false, count: 0 });
  });

  it('stays without a number when the request fails', async () => {
    stubFavorites(() => Response.json({ error: 'boom' }, { status: 400 }));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = await renderHookWithRouter(useFavoritesLink, { queryClient });

    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(result.current.hasCount).toBe(false);
  });
});
