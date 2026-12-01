import type { FavoriteStatus } from '#shared';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { addFavorite } from './addFavorite';

const stubFetch = (response: () => Response): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>(() => Promise.resolve(response()));
  vi.stubGlobal('fetch', mock);
  return mock;
};

const STATUS: FavoriteStatus = { isFavorite: true, count: 1 };

describe('addFavorite', () => {
  it('sends PUT for the show id with the browser id and the signal', async () => {
    const mock = stubFetch(() => Response.json(STATUS));
    const { signal } = new AbortController();

    await addFavorite(42, signal);

    expect(mock).toHaveBeenCalledWith(
      '/api/favorites/42',
      expect.objectContaining({
        method: 'PUT',
        signal,
        headers: expect.objectContaining({ 'X-Client-Id': expect.any(String) }),
      }),
    );
  });

  it('returns the status as the server sent it', async () => {
    stubFetch(() => Response.json(STATUS));

    await expect(addFavorite(42)).resolves.toEqual(STATUS);
  });

  it('rejects with ApiError and keeps the status code', async () => {
    stubFetch(() => Response.json({ error: 'nope' }, { status: 409 }));

    await expect(addFavorite(42)).rejects.toMatchObject({ name: 'ApiError', status: 409 });
  });
});
