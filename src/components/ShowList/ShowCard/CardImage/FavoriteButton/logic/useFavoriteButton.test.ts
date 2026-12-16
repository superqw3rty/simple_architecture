import { QueryClient } from '@tanstack/react-query';
import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';
import { TOGGLE_FAVORITE_ERROR, toggleFavorite } from '@/logic/tasks/toggleFavorite';
import { renderHookWithRouter } from '@/router/testing';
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

const user = { email: 'alice@mail.com' };

const render = (
  props: ShowListItem = show,
  session: { user: typeof user | null } = { user },
  url = '/',
): ReturnType<typeof renderHookWithRouter<ReturnType<typeof useFavoriteButton>>> => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(authQueries.session().queryKey, session);
  return renderHookWithRouter(() => useFavoriteButton({ show: props }), { url, queryClient });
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

  afterEach(cleanup);

  it('names the button after the show and reports the star state', async () => {
    const { result } = await render({ ...show, isFavorite: true });

    expect(result.current).toMatchObject({
      label: 'Favorite Murder',
      isPressed: true,
      iconVariant: 'filled',
    });
  });

  it('shows an outlined star for a show that is not a favorite', async () => {
    const { result } = await render();

    expect(result.current).toMatchObject({ isPressed: false, iconVariant: 'outline' });
  });

  it('passes the id and the current state to the task', async () => {
    const task = holdTask();
    const { result } = await render();

    act(() => result.current.onClick());
    task.finish();

    expect(toggleFavorite).toHaveBeenCalledWith(7, false);
    await vi.waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('is pending while the task runs and ignores a second press', async () => {
    const task = holdTask();
    const { result } = await render();

    act(() => result.current.onClick());
    expect(result.current.isPending).toBe(true);
    act(() => result.current.onClick());
    expect(toggleFavorite).toHaveBeenCalledTimes(1);

    task.finish();
    await vi.waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('stops waiting when the task fails', async () => {
    const task = holdTask();
    const { result } = await render();

    act(() => result.current.onClick());
    task.fail();

    await vi.waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('confirms with a toast once the task is done', async () => {
    vi.mocked(toggleFavorite).mockResolvedValue({ isFavorite: true, error: null });
    const { result } = await render();

    act(() => result.current.onClick());

    await vi.waitFor(() =>
      expect(getSnapshot()).toMatchObject([{ kind: 'added', text: 'Added “Murder” to favorites' }]),
    );
  });

  it('says a show was removed when the server says it is no longer a favorite', async () => {
    vi.mocked(toggleFavorite).mockResolvedValue({ isFavorite: false, error: null });
    const { result } = await render({ ...show, isFavorite: true });

    act(() => result.current.onClick());

    await vi.waitFor(() => expect(getSnapshot()).toMatchObject([{ kind: 'removed' }]));
  });

  it('shows an error toast when the task fails', async () => {
    vi.mocked(toggleFavorite).mockResolvedValue({
      isFavorite: false,
      error: TOGGLE_FAVORITE_ERROR.failed,
    });
    const { result } = await render();

    act(() => result.current.onClick());

    await vi.waitFor(() => expect(getSnapshot()).toMatchObject([{ kind: 'error' }]));
    expect(result.current.isPending).toBe(false);
  });
});
