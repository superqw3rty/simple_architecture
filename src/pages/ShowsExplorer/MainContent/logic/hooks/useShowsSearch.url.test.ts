import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHookWithRouter } from '@/router/testing';
import { useShowsSearch } from './useShowsSearch';

// How picking a genre or a page changes the URL. What is fetched for it: useShowsSearch.test.ts.

// The server never answers: these tests look only at the URL.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => new Promise(() => {})),
  );
});
afterEach(cleanup);

describe('useShowsSearch: the URL', () => {
  it('starts a picked genre from page 1, as a new history entry', async () => {
    const { result, router } = await renderHookWithRouter(useShowsSearch, {
      url: '/?q=murder&page=3',
    });
    const entries = router.history.length;

    await act(async () => result.current.selectGenre('Crime'));

    expect(router.state.location.search).toEqual({ q: 'murder', genre: 'Crime' });
    expect(router.history.length).toBe(entries + 1);
  });

  it('leaves the defaults out of the URL: page 1 and all genres', async () => {
    const { result, router } = await renderHookWithRouter(useShowsSearch, {
      url: '/?q=murder&genre=Crime&page=3',
    });

    await act(async () => result.current.changePage(1));
    expect(router.state.location.search).toEqual({ q: 'murder', genre: 'Crime' });

    await act(async () => result.current.selectGenre(null));
    expect(router.state.location.search).toEqual({ q: 'murder' });
  });

  it('keeps the handlers stable while the search changes', async () => {
    const { result } = await renderHookWithRouter(useShowsSearch, { url: '/?q=murder' });
    const { selectGenre, changePage } = result.current;

    await act(async () => result.current.changePage(2));

    expect(result.current.selectGenre).toBe(selectGenre);
    expect(result.current.changePage).toBe(changePage);
  });
});
