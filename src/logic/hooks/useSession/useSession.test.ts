import { QueryClient } from '@tanstack/react-query';
import { cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';
import { renderHookWithRouter } from '@/router/testing';

import { useSession } from './useSession';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const stubSession = (respond: () => Promise<Response>): void => {
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(respond));
};

const user = { email: 'alice@mail.com' };

describe('useSession', () => {
  it('is loading, not signed in, until the server has answered', async () => {
    stubSession(() => new Promise<Response>(() => {}));

    const { result } = await renderHookWithRouter(useSession);

    expect(result.current).toEqual({ user: null, isSignedIn: false, isLoading: true });
  });

  it('reports a guest', async () => {
    stubSession(() => Promise.resolve(Response.json({ user: null })));

    const { result } = await renderHookWithRouter(useSession);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toEqual({ user: null, isSignedIn: false, isLoading: false });
  });

  it('reports the signed-in user', async () => {
    stubSession(() => Promise.resolve(Response.json({ user })));

    const { result } = await renderHookWithRouter(useSession);

    await waitFor(() => expect(result.current.isSignedIn).toBe(true));
    expect(result.current.user).toEqual(user);
  });

  it('follows the cache when a task writes the session', async () => {
    stubSession(() => Promise.resolve(Response.json({ user: null })));
    const queryClient = new QueryClient();
    const { result } = await renderHookWithRouter(useSession, { queryClient });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    queryClient.setQueryData(authQueries.session().queryKey, { user });

    await waitFor(() => expect(result.current.isSignedIn).toBe(true));
  });
});
