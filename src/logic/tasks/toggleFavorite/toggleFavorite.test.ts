import type { FavoriteStatus } from '#shared';
import { addFavorite, favoriteQueries, queryClient, removeFavorite, showQueries } from '@/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toggleFavorite } from './toggleFavorite';

vi.mock('@/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api')>()),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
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

    await expect(toggleFavorite(7, false)).resolves.toEqual(ADDED);

    expect(addFavorite).toHaveBeenCalledWith(7);
    expect(removeFavorite).not.toHaveBeenCalled();
  });

  it('removes a show that is a favorite', async () => {
    vi.mocked(removeFavorite).mockResolvedValue(REMOVED);

    await expect(toggleFavorite(7, true)).resolves.toEqual(REMOVED);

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

  it('passes the error on untouched and refreshes nothing', async () => {
    const limit = new Error('limit reached');
    vi.mocked(addFavorite).mockRejectedValue(limit);

    await expect(toggleFavorite(7, false)).rejects.toBe(limit);

    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
  });
});
