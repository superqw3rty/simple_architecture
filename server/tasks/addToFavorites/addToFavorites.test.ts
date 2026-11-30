import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listFavorites, putFavorite, resetFavorites } from '#server/entities/favorites/index.ts';
import { LimitError, NotFoundError } from '#server/error.ts';
import type { TvMazeShow } from '#server/tvmaze/types.ts';
import type { Show } from '#shared';
import { fetchWithCache } from '../fetchWithCache/index.ts';
import { addToFavorites, MAX_FAVORITES_PER_CLIENT } from './addToFavorites.ts';

vi.mock('../fetchWithCache/index.ts', () => ({ fetchWithCache: vi.fn() }));

const fetchMock = vi.mocked(fetchWithCache);

const ALICE = 'alice';
const BOB = 'bob';
const NOW = 1_000;

// Only the fields that matter here; mapShow tolerates the rest being absent.
const dto = (id: number): TvMazeShow =>
  ({ id, name: `Show ${id}`, genres: ['Drama'] }) as TvMazeShow;

const fill = (count: number): void => {
  for (let id = 1; id <= count; id += 1) {
    putFavorite(ALICE, { id, name: `Show ${id}` } as Show);
  }
};

describe('addToFavorites', () => {
  beforeEach(() => {
    resetFavorites();
    fetchMock.mockReset();
    fetchMock.mockImplementation((path) => Promise.resolve(dto(Number(path.split('/').pop()))));
  });

  it('takes the show from TVmaze by id and stores it mapped', async () => {
    await expect(addToFavorites(ALICE, 7, NOW)).resolves.toEqual({ isFavorite: true, count: 1 });

    expect(fetchMock).toHaveBeenCalledWith('/shows/7', NOW);
    expect(listFavorites(ALICE)).toEqual([
      expect.objectContaining({ id: 7, name: 'Show 7', genres: ['Drama'], summary: '' }),
    ]);
  });

  it('is idempotent: a second add neither fetches nor duplicates', async () => {
    await addToFavorites(ALICE, 7, NOW);
    await expect(addToFavorites(ALICE, 7, NOW + 1)).resolves.toEqual({
      isFavorite: true,
      count: 1,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the lists of two browsers apart', async () => {
    await addToFavorites(ALICE, 1, NOW);
    await addToFavorites(BOB, 2, NOW);

    expect(listFavorites(ALICE).map((show) => show.id)).toEqual([1]);
    expect(listFavorites(BOB).map((show) => show.id)).toEqual([2]);
  });

  it('refuses one show over the limit, but still accepts one already there', async () => {
    fill(MAX_FAVORITES_PER_CLIENT);

    await expect(addToFavorites(ALICE, 9999, NOW)).rejects.toBeInstanceOf(LimitError);
    await expect(addToFavorites(ALICE, 1, NOW)).resolves.toEqual({
      isFavorite: true,
      count: MAX_FAVORITES_PER_CLIENT,
    });
  });

  it('passes "no such show" through and stores nothing', async () => {
    fetchMock.mockRejectedValue(new NotFoundError('TVmaze: /shows/404 not found'));

    await expect(addToFavorites(ALICE, 404, NOW)).rejects.toBeInstanceOf(NotFoundError);
    expect(listFavorites(ALICE)).toEqual([]);
  });
});
