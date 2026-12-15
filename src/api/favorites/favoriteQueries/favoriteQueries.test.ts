import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { favoriteQueries } from './favoriteQueries';

import type { FavoritesList } from '#shared';

const LIST: FavoritesList = { items: [], count: 0 };

describe('favoriteQueries', () => {
  it('puts the list under the favorites root, so one invalidation reaches it', () => {
    expect(favoriteQueries.list().queryKey.slice(0, 1)).toEqual(favoriteQueries.all());
  });

  it('keeps the list fresh for 30 seconds', () => {
    expect(favoriteQueries.list().staleTime).toBe(30_000);
  });

  it('loads the list through the API', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(LIST)));
    vi.stubGlobal('fetch', fetchMock);

    const data = await new QueryClient().fetchQuery(favoriteQueries.list());

    expect(data).toEqual(LIST);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/favorites');
  });

  it('is enabled unless asked otherwise', () => {
    expect(favoriteQueries.list().enabled).toBe(true);
    expect(favoriteQueries.count().enabled).toBe(true);
    expect(favoriteQueries.list({}).enabled).toBe(true);
  });

  it('can be switched off for a guest', () => {
    expect(favoriteQueries.list({ enabled: false }).enabled).toBe(false);
    expect(favoriteQueries.count({ enabled: false }).enabled).toBe(false);
  });

  it('counts from the same cache entry as the list', () => {
    expect(favoriteQueries.count().queryKey).toEqual(favoriteQueries.list().queryKey);
    expect(favoriteQueries.count().select?.({ items: [], count: 4 })).toBe(4);
  });
});
