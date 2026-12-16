import { QueryClient } from '@tanstack/react-query';
import { act, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';
import { toggleFavorite } from '@/logic/tasks/toggleFavorite';
import { renderHookWithRouter } from '@/router/testing';
import type { ShowListItem } from '@/types/show';

import { useFavoriteButton } from './useFavoriteButton';

vi.mock('@/logic/tasks/toggleFavorite');

afterEach(cleanup);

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
  isFavorite: true,
};

const renderAsGuest = (
  url = '/',
): ReturnType<typeof renderHookWithRouter<ReturnType<typeof useFavoriteButton>>> => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(authQueries.session().queryKey, { user: null });
  return renderHookWithRouter(() => useFavoriteButton({ show }), { url, queryClient });
};

describe('useFavoriteButton for a guest', () => {
  it('offers to sign in instead of a toggle', async () => {
    const { result } = await renderAsGuest();

    expect(result.current).toMatchObject({
      label: 'Sign in to favorite Murder',
      isPressed: undefined,
      iconVariant: 'outline',
    });
  });

  it('leads to the login page with the way back, without the task', async () => {
    const url = '/?q=murder&page=2';
    const { result, router } = await renderAsGuest(url);

    await act(async () => result.current.onClick());

    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toEqual({ redirect: url });
    expect(toggleFavorite).not.toHaveBeenCalled();
  });
});
