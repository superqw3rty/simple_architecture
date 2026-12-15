import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { authQueries } from './authQueries';

import type { Session } from '#shared';

const SESSION: Session = { user: { email: 'ann@example.com' } };

describe('authQueries', () => {
  it('keeps the session under the auth root', () => {
    expect(authQueries.all()).toEqual(['auth']);
    expect(authQueries.session().queryKey).toEqual(['auth', 'session']);
  });

  it('never goes stale on its own: only login, logout and a 401 change who is signed in', () => {
    expect(authQueries.session().staleTime).toBe(Infinity);
  });

  it('loads the session through the API', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(SESSION)));
    vi.stubGlobal('fetch', fetchMock);

    const data = await new QueryClient().fetchQuery(authQueries.session());

    expect(data).toEqual(SESSION);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/auth/session');
  });
});
