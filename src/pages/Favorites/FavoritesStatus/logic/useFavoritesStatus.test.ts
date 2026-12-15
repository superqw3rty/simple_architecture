import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LIST_STATE } from '@/constants/listState';
import { renderHookWithRouter } from '@/router/testing';
import type { ListState } from '@/types/listState';

import { useFavoritesStatus } from './useFavoritesStatus';

afterEach(cleanup);

type Rendered = ReturnType<typeof renderHookWithRouter<ReturnType<typeof useFavoritesStatus>>>;

const render = (state: ListState): Rendered =>
  renderHookWithRouter(() => useFavoritesStatus({ state, onRetry: vi.fn() }), {
    url: '/favorites',
  });

describe('useFavoritesStatus', () => {
  it.each([
    [LIST_STATE.error, { hasError: true, isEmpty: false }],
    [LIST_STATE.empty, { hasError: false, isEmpty: true }],
    [LIST_STATE.loading, { hasError: false, isEmpty: false }],
    [LIST_STATE.list, { hasError: false, isEmpty: false }],
  ] as const)('for the %s state shows %j', async (state, expected) => {
    const { result } = await render(state);

    expect(result.current).toMatchObject(expected);
  });

  it('goes to the search from the empty state', async () => {
    const { result, router } = await render(LIST_STATE.empty);

    await act(async () => result.current.onFindShows());

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});
