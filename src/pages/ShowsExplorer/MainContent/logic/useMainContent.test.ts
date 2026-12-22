import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, type Mock, vi } from 'vitest';

import { renderHookWithRouter } from '@/router/testing';
import type { ShowsPage } from '@/types/show';

import { SEARCH_STATE } from '../constants';
import { useMainContent } from './useMainContent';

afterEach(cleanup);

const page = (totalAll: number): ShowsPage => ({
  items: [],
  page: 1,
  totalPages: 1,
  total: totalAll,
  pageSize: 3,
  genres: [],
  totalAll,
});

const stubFetch = (...answers: Array<() => Response>): Mock<typeof fetch> => {
  const queue = [...answers];
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve((queue.shift() ?? answers.at(-1) ?? failure)()),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const found = (totalAll: number): (() => Response) => {
  return () => Response.json(page(totalAll));
};

function failure(): Response {
  return new Response(null, { status: 500 });
}

describe('useMainContent', () => {
  it('is idle on the start screen and gives no results', async () => {
    stubFetch(found(10));

    const { result } = await renderHookWithRouter(useMainContent);

    expect(result.current).toMatchObject({ state: SEARCH_STATE.idle, results: null });
  });

  it('gives the results only in the list state', async () => {
    stubFetch(found(10));

    const { result } = await renderHookWithRouter(useMainContent, { url: '/?q=murder' });

    expect(result.current).toMatchObject({ state: SEARCH_STATE.loading, results: null });
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));
    expect(result.current.results).toMatchObject({ totalAll: 10 });
  });

  it('keeps an empty search out of the results', async () => {
    stubFetch(found(0));

    const { result } = await renderHookWithRouter(useMainContent, { url: '/?q=zzz' });

    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.empty));
    expect(result.current.results).toBeNull();
  });

  it('keeps the results on screen when a background refetch fails', async () => {
    const fetchMock = stubFetch(found(10), failure);
    const { result } = await renderHookWithRouter(useMainContent, { url: '/?q=murder' });
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));

    act(() => result.current.onRetry());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.isBusy).toBe(false));

    expect(result.current.state).toBe(SEARCH_STATE.list);
    expect(result.current.results).toMatchObject({ totalAll: 10 });
  });

  it('moves focus to <main> on retry and loads the search again', async () => {
    stubFetch(failure, found(10));
    const { result } = await renderHookWithRouter(useMainContent, { url: '/?q=murder' });
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.error));

    const main = document.createElement('main');
    main.tabIndex = -1;
    document.body.append(main);
    result.current.mainRef.current = main;
    act(() => result.current.onRetry());

    expect(document.activeElement).toBe(main);
    await waitFor(() => expect(result.current.state).toBe(SEARCH_STATE.list));
    main.remove();
  });
});
