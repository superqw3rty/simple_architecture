import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHookWithRouter } from '@/router/testing';
import type { FavoritesState } from '../../types';
import { useFavoritesStatus } from './useFavoritesStatus';

afterEach(cleanup);

type Rendered = ReturnType<typeof renderHookWithRouter<ReturnType<typeof useFavoritesStatus>>>;

const render = (state: FavoritesState): Rendered =>
  renderHookWithRouter(() => useFavoritesStatus({ state, onRetry: vi.fn() }), {
    url: '/favorites',
  });

describe('useFavoritesStatus', () => {
  it.each([
    ['error', { hasError: true, isEmpty: false }],
    ['empty', { hasError: false, isEmpty: true }],
    ['loading', { hasError: false, isEmpty: false }],
    ['list', { hasError: false, isEmpty: false }],
  ] as const)('for the %s state shows %j', async (state, expected) => {
    const { result } = await render(state);

    expect(result.current).toMatchObject(expected);
  });

  it('goes to the search from the empty state', async () => {
    const { result, router } = await render('empty');

    await act(async () => result.current.onFindShows());

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});
