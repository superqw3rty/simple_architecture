import { useNavigate, type UseNavigateResult, useSearch } from '@tanstack/react-router';
import { act, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { router as appRouter } from '../router';
import type { ShowsSearch } from '../utils/parseSearch';
import { createTestRouter, renderHookWithRouter } from './renderHookWithRouter';

afterEach(cleanup);

interface SearchPage {
  search: ShowsSearch;
  navigate: UseNavigateResult<string>;
}

const useSearchPage = (): SearchPage => ({
  search: useSearch({ from: '/' }),
  navigate: useNavigate(),
});

describe('renderHookWithRouter', () => {
  it('has the same route ids as the app, so a presenter finds its route', () => {
    const testIds = Object.keys(createTestRouter(() => null).routesById).sort();
    const appIds = Object.keys(appRouter.routesById).sort();

    expect(testIds).toEqual(appIds);
  });

  it('validates the search of the start url like the app does', async () => {
    const { result } = await renderHookWithRouter(useSearchPage, {
      url: '/?q=murder&page=abc',
    });

    expect(result.current.search).toEqual({ q: 'murder' });
  });

  it('drops a foreign redirect of the login page like the app does', async () => {
    const { result } = await renderHookWithRouter(() => useSearch({ from: '/login' }), {
      url: '/login?redirect=//evil.example',
    });

    expect(result.current.redirect).toBeUndefined();
  });

  it('re-reads the hook when it navigates', async () => {
    const { result, router } = await renderHookWithRouter(useSearchPage, { url: '/?q=murder' });

    await act(() => result.current.navigate({ to: '/', search: { q: 'murder', page: 2 } }));

    expect(result.current.search).toEqual({ q: 'murder', page: 2 });
    expect(router.state.location.search).toEqual({ q: 'murder', page: 2 });
  });
});
