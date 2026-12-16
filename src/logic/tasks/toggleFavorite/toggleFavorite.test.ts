import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addFavorite,
  authQueries,
  favoriteQueries,
  isFavoritesLimitError,
  isUnauthorizedError,
  queryClient,
  removeFavorite,
  showQueries,
} from '@/api';

import { TOGGLE_FAVORITE_ERROR } from './constants';
import { toggleFavorite } from './toggleFavorite';

import type { FavoriteStatus } from '#shared';

vi.mock('@/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api')>()),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  isFavoritesLimitError: vi.fn(),
  isUnauthorizedError: vi.fn(),
}));

const ADDED: FavoriteStatus = { isFavorite: true, count: 3 };
const REMOVED: FavoriteStatus = { isFavorite: false, count: 2 };

describe('toggleFavorite', () => {
  beforeEach(() => {
    queryClient.clear();
    vi.resetAllMocks();
    vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
  });

  it('adds a show that is not a favorite yet', async () => {
    vi.mocked(addFavorite).mockResolvedValue(ADDED);

    await expect(toggleFavorite(7, false)).resolves.toEqual({ isFavorite: true, error: null });

    expect(addFavorite).toHaveBeenCalledWith(7);
    expect(removeFavorite).not.toHaveBeenCalled();
  });

  it('removes a show that is a favorite', async () => {
    vi.mocked(removeFavorite).mockResolvedValue(REMOVED);

    await expect(toggleFavorite(7, true)).resolves.toEqual({ isFavorite: false, error: null });

    expect(removeFavorite).toHaveBeenCalledWith(7);
    expect(addFavorite).not.toHaveBeenCalled();
  });

  it('refreshes search results and the favorites list', async () => {
    vi.mocked(addFavorite).mockResolvedValue(ADDED);

    await toggleFavorite(7, false);

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: showQueries.all() });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: favoriteQueries.all() });
  });

  it('waits for the refresh before it resolves', async () => {
    vi.mocked(addFavorite).mockResolvedValue(ADDED);
    let finishRefresh: () => void = () => undefined;
    vi.spyOn(queryClient, 'invalidateQueries').mockReturnValue(
      new Promise<void>((resolve) => {
        finishRefresh = resolve;
      }),
    );
    let isDone = false;

    const task = toggleFavorite(7, false).then(() => {
      isDone = true;
    });
    await vi.waitFor(() => expect(queryClient.invalidateQueries).toHaveBeenCalled());
    expect(isDone).toBe(false);

    finishRefresh();
    await task;
    expect(isDone).toBe(true);
  });

  it('reports a full list as the limit and refreshes nothing', async () => {
    vi.mocked(addFavorite).mockRejectedValue(new Error('409'));
    vi.mocked(isFavoritesLimitError).mockReturnValue(true);

    await expect(toggleFavorite(7, false)).resolves.toEqual({
      isFavorite: false,
      error: TOGGLE_FAVORITE_ERROR.limit,
    });

    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
  });

  it('reports a lost sign-in as signedOut and only asks again who the user is', async () => {
    vi.mocked(addFavorite).mockRejectedValue(new Error('401'));
    vi.mocked(isUnauthorizedError).mockReturnValue(true);

    await expect(toggleFavorite(7, false)).resolves.toEqual({
      isFavorite: false,
      error: TOGGLE_FAVORITE_ERROR.signedOut,
    });

    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(1);
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: authQueries.session().queryKey,
    });
  });

  it('reports any other failure as failed and keeps the star as it was', async () => {
    vi.mocked(removeFavorite).mockRejectedValue(new Error('offline'));
    vi.mocked(isFavoritesLimitError).mockReturnValue(false);

    await expect(toggleFavorite(7, true)).resolves.toEqual({
      isFavorite: true,
      error: TOGGLE_FAVORITE_ERROR.failed,
    });

    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
  });
});
