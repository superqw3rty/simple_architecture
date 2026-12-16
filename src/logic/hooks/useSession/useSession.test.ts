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

    expect(result.current).toMatchObject({
      user: null,
      isSignedIn: false,
      isGuest: false,
      isLoading: true,
    });
  });

  it('reports a guest', async () => {
    stubSession(() => Promise.resolve(Response.json({ user: null })));

    const { result } = await renderHookWithRouter(useSession);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ user: null, isSignedIn: false, isGuest: true });
  });

  it('knows nothing after a failure, and retry asks again', async () => {
    const answers = [Response.json({ error: 'boom' }, { status: 400 })];
    stubSession(() => Promise.resolve(answers.shift() ?? Response.json({ user: null })));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = await renderHookWithRouter(useSession, { queryClient });
    await waitFor(() => expect(result.current.isFailed).toBe(true));
    expect(result.current.isGuest).toBe(false);

    result.current.retry();

    await waitFor(() => expect(result.current.isGuest).toBe(true));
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
