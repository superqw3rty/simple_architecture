import type { FavoriteStatus } from '#shared';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { removeFavorite } from './removeFavorite';

const stubFetch = (response: () => Response): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>(() => Promise.resolve(response()));
  vi.stubGlobal('fetch', mock);
  return mock;
};

const STATUS: FavoriteStatus = { isFavorite: true, count: 1 };

describe('removeFavorite', () => {
  it('sends DELETE for the show id with the browser id and the signal', async () => {
    const mock = stubFetch(() => Response.json(STATUS));
    const { signal } = new AbortController();

    await removeFavorite(42, signal);

    expect(mock).toHaveBeenCalledWith(
      '/api/favorites/42',
      expect.objectContaining({
        method: 'DELETE',
        signal,
        headers: expect.objectContaining({ 'X-Client-Id': expect.any(String) }),
      }),
    );
  });

  it('returns the status as the server sent it', async () => {
    stubFetch(() => Response.json(STATUS));

    await expect(removeFavorite(42)).resolves.toEqual(STATUS);
  });

  it('rejects with ApiError and keeps the status code', async () => {
    stubFetch(() => Response.json({ error: 'nope' }, { status: 500 }));

    await expect(removeFavorite(42)).rejects.toMatchObject({ name: 'ApiError', status: 500 });
  });
});
