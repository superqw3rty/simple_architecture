import { describe, expect, it, type Mock, vi } from 'vitest';

import { ApiError } from '../../core/ApiError';
import { addFavorite, isFavoritesLimitError } from './addFavorite';

import type { FavoriteStatus } from '#shared';

const stubFetch = (response: () => Response): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>(() => Promise.resolve(response()));
  vi.stubGlobal('fetch', mock);
  return mock;
};

const STATUS: FavoriteStatus = { isFavorite: true, count: 1 };

describe('addFavorite', () => {
  it('sends PUT for the show id with the signal', async () => {
    const mock = stubFetch(() => Response.json(STATUS));
    const { signal } = new AbortController();

    await addFavorite(42, signal);

    expect(mock).toHaveBeenCalledWith(
      '/api/favorites/42',
      expect.objectContaining({
        method: 'PUT',
        signal,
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

describe('isFavoritesLimitError', () => {
  it('is true for the 409 the server sends when the list is full', () => {
    expect(isFavoritesLimitError(new ApiError('limit', 409))).toBe(true);
  });

  it.each([new ApiError('down', 502), new ApiError('offline', 0), new Error('boom'), 'oops'])(
    'is false for any other failure: %s',
    (error) => {
      expect(isFavoritesLimitError(error)).toBe(false);
    },
  );
});
