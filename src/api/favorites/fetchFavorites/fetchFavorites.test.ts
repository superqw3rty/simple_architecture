import { describe, expect, it, type Mock, vi } from 'vitest';

import { fetchFavorites } from './fetchFavorites';

import type { FavoritesList } from '#shared';

const stubFetch = (response: () => Response): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>(() => Promise.resolve(response()));
  vi.stubGlobal('fetch', mock);
  return mock;
};

const LIST: FavoritesList = { items: [], count: 0 };

describe('fetchFavorites', () => {
  it('gets the list from our API with the signal', async () => {
    const mock = stubFetch(() => Response.json(LIST));
    const { signal } = new AbortController();

    await fetchFavorites(signal);

    expect(mock).toHaveBeenCalledWith(
      '/api/favorites',
      expect.objectContaining({
        method: 'GET',
        signal,
      }),
    );
  });

  it('returns the list as the server sent it', async () => {
    stubFetch(() => Response.json(LIST));

    await expect(fetchFavorites()).resolves.toEqual(LIST);
  });

  it('rejects with ApiError when the server fails', async () => {
    stubFetch(() => Response.json({ error: 'boom' }, { status: 500 }));

    await expect(fetchFavorites()).rejects.toMatchObject({ name: 'ApiError', status: 500 });
  });
});
