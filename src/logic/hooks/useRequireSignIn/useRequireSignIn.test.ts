import { QueryClient } from '@tanstack/react-query';
import { cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';
import { renderHookWithRouter } from '@/router/testing';

import { useRequireSignIn } from './useRequireSignIn';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const render = async (
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
): ReturnType<typeof renderHookWithRouter<void>> =>
  renderHookWithRouter(() => useRequireSignIn('/favorites'), { url: '/favorites', queryClient });

const stubSession = (respond: () => Promise<Response>): void => {
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(respond));
};

describe('useRequireSignIn', () => {
  it('sends a guest to the login page, with the way back', async () => {
    stubSession(() => Promise.resolve(Response.json({ user: null })));

    const { router } = await render();

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toEqual({ redirect: '/favorites' });
  });

  it('keeps a signed-in user on the page', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(authQueries.session().queryKey, {
      user: { email: 'alice@mail.com' },
    });

    const { router } = await render(queryClient);

    expect(router.state.location.pathname).toBe('/favorites');
  });

  it('waits while the session is loading', async () => {
    stubSession(() => new Promise<Response>(() => {}));

    const { router } = await render();

    expect(router.state.location.pathname).toBe('/favorites');
  });

  it('stays when the session request fails', async () => {
    stubSession(() => Promise.resolve(Response.json({ error: 'boom' }, { status: 400 })));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { router } = await render(queryClient);

    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(router.state.location.pathname).toBe('/favorites');
  });
});
