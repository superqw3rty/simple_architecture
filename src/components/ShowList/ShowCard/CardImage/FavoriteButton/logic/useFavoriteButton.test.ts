import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toggleFavorite } from '@/logic/tasks/toggleFavorite';
import type { ShowListItem } from '@/types/show';
import { useFavoriteButton } from './useFavoriteButton';

vi.mock('@/logic/tasks/toggleFavorite');

const show: ShowListItem = {
  id: 7,
  name: 'Murder',
  genres: [],
  imageUrl: null,
  rating: null,
  year: null,
  language: null,
  status: null,
  summary: '',
  isFavorite: false,
};

// Lets the test decide when the task finishes.
function holdTask(): { finish: () => void; fail: () => void } {
  let finish = (): void => {};
  let fail = (): void => {};
  vi.mocked(toggleFavorite).mockReturnValue(
    new Promise((resolve, reject) => {
      finish = (): void => resolve({ isFavorite: true, count: 1 });
      fail = (): void => reject(new Error('boom'));
    }),
  );
  return { finish: () => finish(), fail: () => fail() };
}

describe('useFavoriteButton', () => {
  beforeEach(() => vi.resetAllMocks());

  it('names the button after the show and reports the star state', () => {
    const { result } = renderHook(() => useFavoriteButton({ show: { ...show, isFavorite: true } }));

    expect(result.current).toMatchObject({ label: 'Favorite Murder', isPressed: true });
  });

  it('passes the id and the current state to the task', async () => {
    const task = holdTask();
    const { result } = renderHook(() => useFavoriteButton({ show }));

    act(() => result.current.onClick());
    task.finish();

    expect(toggleFavorite).toHaveBeenCalledWith(7, false);
    await vi.waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('is pending while the task runs and ignores a second press', async () => {
    const task = holdTask();
    const { result } = renderHook(() => useFavoriteButton({ show }));

    act(() => result.current.onClick());
    expect(result.current.isPending).toBe(true);
    act(() => result.current.onClick());
    expect(toggleFavorite).toHaveBeenCalledTimes(1);

    task.finish();
    await vi.waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('stops waiting when the task fails', async () => {
    const task = holdTask();
    const { result } = renderHook(() => useFavoriteButton({ show }));

    act(() => result.current.onClick());
    task.fail();

    await vi.waitFor(() => expect(result.current.isPending).toBe(false));
  });
});
