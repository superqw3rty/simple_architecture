import { QueryClient } from '@tanstack/react-query';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';
import { LIST_STATE } from '@/constants/listState';
import { renderHookWithRouter } from '@/router/testing';
import type { Show } from '@/types/show';

import { useFavorites } from './useFavorites';

import type { FavoritesList } from '#shared';

afterEach(cleanup);

const show: Show = {
  id: 1,
  name: 'Murder',
  genres: [],
  imageUrl: null,
  rating: null,
  year: null,
  language: null,
  status: null,
  summary: '',
};

const stubFetch = (...answers: Array<() => Response>): void => {
  const queue = [...answers];
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => Promise.resolve((queue.shift() ?? answers.at(-1) ?? list([]))())),
  );
};

const list = (items: Show[]): (() => Response) => {
  const body: FavoritesList = { items, count: items.length };
  return () => Response.json(body);
};

const failure = (): Response => Response.json({ error: 'boom' }, { status: 400 });

const noRetry = (): QueryClient =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

const signedIn = (queryClient = noRetry()): QueryClient => {
  queryClient.setQueryData(authQueries.session().queryKey, { user: { email: 'alice@mail.com' } });
  return queryClient;
};

const render = (
  queryClient = signedIn(),
): ReturnType<typeof renderHookWithRouter<ReturnType<typeof useFavorites>>> =>
  renderHookWithRouter(useFavorites, { url: '/favorites', queryClient });

describe('useFavorites', () => {
  it('sends a guest to the login page without asking for the list', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.resolve(Response.json({ user: null })),
    );
    vi.stubGlobal('fetch', fetch);

    const { router } = await render(noRetry());

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('shows an error when the session is unknown, and retry asks for it again', async () => {
    stubFetch(failure, () => Response.json({ user: { email: 'a@mail.com' } }), list([show]));

    const { result } = await render(noRetry());
    await waitFor(() => expect(result.current.state).toBe(LIST_STATE.error));

    act(() => result.current.onRetry());

    await waitFor(() => expect(result.current.state).toBe(LIST_STATE.list));
  });

  it('shows the loading state until the list comes', async () => {
    stubFetch(list([show]));

    const { result } = await render();

    expect(result.current.state).toBe(LIST_STATE.loading);
    await waitFor(() => expect(result.current.state).toBe(LIST_STATE.list));
  });

  it('lists the favorites marked as favorites, with their count', async () => {
    stubFetch(list([show, { ...show, id: 2 }]));

    const { result } = await render();

    await waitFor(() => expect(result.current.state).toBe(LIST_STATE.list));
    expect(result.current.shows.map((item) => item.isFavorite)).toEqual([true, true]);
    expect(result.current).toMatchObject({ statusText: '2 saved shows', isStatusHidden: false });
  });

  it('shows the empty state for a list without shows', async () => {
    stubFetch(list([]));

    const { result } = await render();

    await waitFor(() => expect(result.current.state).toBe(LIST_STATE.empty));
    expect(result.current).toMatchObject({ shows: [], statusText: 'No favorites yet' });
    expect(result.current.isStatusHidden).toBe(true);
  });

  it('shows the error state, and retry loads the list', async () => {
    stubFetch(failure, list([show]));

    const { result } = await render();
    await waitFor(() => expect(result.current.state).toBe(LIST_STATE.error));

    act(() => result.current.onRetry());

    await waitFor(() => expect(result.current.state).toBe(LIST_STATE.list));
    expect(result.current.shows).toHaveLength(1);
  });
});
