import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TOGGLE_FAVORITE_ERROR, toggleFavorite } from '@/logic/tasks/toggleFavorite';
import { getSnapshot } from '@/stores/toasts';
import { resetToasts } from '@/stores/toasts/toasts';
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
    new Promise((resolve) => {
      finish = (): void => resolve({ isFavorite: true, error: null });
      fail = (): void => resolve({ isFavorite: false, error: TOGGLE_FAVORITE_ERROR.failed });
    }),
  );
  return { finish: () => finish(), fail: () => fail() };
}

describe('useFavoriteButton', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resetToasts();
  });

  it('names the button after the show and reports the star state', () => {
    const { result } = renderHook(() => useFavoriteButton({ show: { ...show, isFavorite: true } }));

    expect(result.current).toMatchObject({
      label: 'Favorite Murder',
      isPressed: true,
      iconVariant: 'filled',
    });
  });

  it('shows an outlined star for a show that is not a favorite', () => {
    const { result } = renderHook(() => useFavoriteButton({ show }));

    expect(result.current).toMatchObject({ isPressed: false, iconVariant: 'outline' });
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

  it('confirms with a toast once the task is done', async () => {
    vi.mocked(toggleFavorite).mockResolvedValue({ isFavorite: true, error: null });
    const { result } = renderHook(() => useFavoriteButton({ show }));

    act(() => result.current.onClick());

    await vi.waitFor(() =>
      expect(getSnapshot()).toMatchObject([{ kind: 'added', text: 'Added “Murder” to favorites' }]),
    );
  });

  it('says a show was removed when the server says it is no longer a favorite', async () => {
    vi.mocked(toggleFavorite).mockResolvedValue({ isFavorite: false, error: null });
    const { result } = renderHook(() => useFavoriteButton({ show: { ...show, isFavorite: true } }));

    act(() => result.current.onClick());

    await vi.waitFor(() => expect(getSnapshot()).toMatchObject([{ kind: 'removed' }]));
  });

  it('shows an error toast when the task fails', async () => {
    vi.mocked(toggleFavorite).mockResolvedValue({
      isFavorite: false,
      error: TOGGLE_FAVORITE_ERROR.failed,
    });
    const { result } = renderHook(() => useFavoriteButton({ show }));

    act(() => result.current.onClick());

    await vi.waitFor(() => expect(getSnapshot()).toMatchObject([{ kind: 'error' }]));
    expect(result.current.isPending).toBe(false);
  });
});
