import { queryOptions } from '@tanstack/react-query';

import { SESSION_KEY } from '../../core/queryClient';
import { fetchSession } from '../fetchSession';

import type { Session } from '#shared';

type SessionKey = typeof SESSION_KEY;
type SessionOptions = ReturnType<typeof queryOptions<Session, Error, Session, SessionKey>>;

export const authQueries = {
  all: (): readonly ['auth'] => ['auth'] as const,

  session: (): SessionOptions =>
    queryOptions({
      queryKey: SESSION_KEY,
      queryFn: ({ signal }) => fetchSession(signal),
      staleTime: Infinity,
    }),
};
