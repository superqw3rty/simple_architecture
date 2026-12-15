import { beforeEach, describe, expect, it } from 'vitest';

import { authQueries, favoriteQueries, queryClient, showQueries } from '@/api';

import { applySession } from './applySession';

import type { Session } from '#shared';

const USER = { email: 'alice@mail.com' };
const SESSION_KEY = authQueries.session().queryKey;
// Any key under the root will do: the task works with everything below it.
const FAVORITES_KEY = [...favoriteQueries.all(), 'list'];
const SHOWS_KEY = [...showQueries.all(), 'page'];

describe('applySession', () => {
  beforeEach(() => {
    queryClient.clear();
    queryClient.setQueryData(FAVORITES_KEY, 'favorites of the previous user');
    queryClient.setQueryData(SHOWS_KEY, 'stars of the previous user');
  });

  it('writes the user into the session without a request', async () => {
    await applySession(USER);

    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: USER });
  });

  it('writes a guest into the session', async () => {
    queryClient.setQueryData(SESSION_KEY, { user: USER });

    await applySession(null);

    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: null });
  });

  it('forgets the favorites of the previous user', async () => {
    await applySession(USER);

    expect(queryClient.getQueryData(FAVORITES_KEY)).toBeUndefined();
  });

  it('marks the search results as outdated: the stars in them are not ours', async () => {
    await applySession(USER);

    expect(queryClient.getQueryState(SHOWS_KEY)?.isInvalidated).toBe(true);
  });

  it('is not overwritten by a session request that was already on its way', async () => {
    let answer: (session: Session) => void = () => undefined;
    const late = queryClient
      .fetchQuery({
        queryKey: SESSION_KEY,
        queryFn: () =>
          new Promise<Session>((resolve) => {
            answer = resolve;
          }),
      })
      .catch(() => undefined);

    await applySession(USER);
    answer({ user: null });
    await late;

    expect(queryClient.getQueryData(SESSION_KEY)).toEqual({ user: USER });
  });
});
