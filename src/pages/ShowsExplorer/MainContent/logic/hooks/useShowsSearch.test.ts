import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, type Mock, vi } from 'vitest';

import { renderHookWithRouter } from '@/router/testing';
import type { ShowsPage } from '@/types/show';

import { SEARCH_STATE } from '../../constants';
import { useShowsSearch } from './useShowsSearch';

afterEach(cleanup);

// Our API answers with the page it was asked for; the term goes into the total to tell searches apart.
const pageFor = (url: string): ShowsPage => {
  const params = new URL(url, 'http://test').searchParams;
  return {
    items: [],
    page: Number(params.get('page')),
    totalPages: 4,
    total: params.get('genre') ? 1 : 10,
    pageSize: 3,
    genres: [{ name: 'Crime', count: 9 }],
    totalAll: params.get('q') === 'murder' ? 10 : 7,
  };
};

const stubFetch = (): Mock<typeof fetch> => {
  const mock = vi.fn<typeof fetch>((input) =>
    Promise.resolve(Response.json(pageFor(String(input)))),
  );
  vi.stubGlobal('fetch', mock);
  return mock;
};

const lastUrl = (mock: Mock<typeof fetch>): string => String(mock.mock.lastCall?.[0]);

// Holds the next answer until release(), so the state while a request is in flight can be checked.
function holdAnswers(mock: Mock<typeof fetch>): () => void {
  let answer = (): void => {};
  mock.mockImplementation(
    (input) =>
      new Promise((resolve) => {
        answer = (): void => resolve(Response.json(pageFor(String(input))));
      }),
  );
  return () => act(() => answer());
}

type Rendered = Awaited<ReturnType<typeof renderHookWithRouter<ReturnType<typeof useShowsSearch>>>>;

const renderSearch = (url: string): Promise<Rendered> =>
  renderHookWithRouter(useShowsSearch, { url });

describe('useShowsSearch', () => {
  it('stays idle and sends nothing without a term', async () => {
    const mock = stubFetch();

    const { result } = await renderSearch('/');

    expect(result.current).toMatchObject({ term: '', results: null, state: SEARCH_STATE.idle });
    expect(mock).not.toHaveBeenCalled();
  });

  it('loads the first page of all genres for the term in the URL', async () => {
    const mock = stubFetch();

    const { result } = await renderSearch('/?q=murder');

    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));
    expect(result.current).toMatchObject({ term: 'murder', genre: null });
    expect(result.current.results).toMatchObject({ page: 1, totalAll: 10 });
    expect(lastUrl(mock)).toBe('/api/shows?q=murder&page=1');
  });

  it('asks for the genre and page from a shared link', async () => {
    const mock = stubFetch();

    const { result } = await renderSearch('/?q=murder&genre=Crime&page=2');

    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));
    expect(result.current.genre).toBe('Crime');
    expect(lastUrl(mock)).toBe('/api/shows?q=murder&genre=Crime&page=2');
  });

  it('writes the page to the URL and keeps the previous page on screen while it loads', async () => {
    const mock = stubFetch();
    const { result, router } = await renderSearch('/?q=murder');
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));

    const release = holdAnswers(mock);
    await act(async () => result.current.onPageChange(2));

    expect(router.state.location.search).toEqual({ q: 'murder', page: 2 });
    await waitFor(() => expect(result.current.isFetching).toBe(true));
    expect(result.current).toMatchObject({ state: SEARCH_STATE.list, results: { page: 1 } });

    release();
    await waitFor(() => expect(result.current.results?.page).toBe(2));
    expect(lastUrl(mock)).toBe('/api/shows?q=murder&page=2');
  });

  it('does not pass the old results off as a new term', async () => {
    const mock = stubFetch();
    const { result, router } = await renderSearch('/?q=murder');
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));

    const release = holdAnswers(mock);
    await act(() => router.navigate({ to: '/', search: { q: 'batman' } }));

    expect(result.current).toMatchObject({
      term: 'batman',
      results: null,
      state: SEARCH_STATE.loading,
    });
    release();
    await waitFor(() => expect(result.current.results?.totalAll).toBe(7));
  });

  it('reports a failed search, and goes back to loading, not error, while a retry runs', async () => {
    const mock = vi.fn<typeof fetch>(() => Promise.resolve(new Response(null, { status: 500 })));
    vi.stubGlobal('fetch', mock);
    const { result } = await renderSearch('/?q=murder');
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.error));
    expect(result.current.results).toBeNull();

    const release = holdAnswers(mock);
    act(() => void result.current.refetch());

    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.loading));

    release();
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));
  });
});
