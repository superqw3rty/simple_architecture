import { queryOptions } from '@tanstack/react-query';
import type { Session } from '#shared';
import { fetchSession } from '../fetchSession';

type SessionKey = readonly ['auth', 'session'];
type SessionOptions = ReturnType<typeof queryOptions<Session, Error, Session, SessionKey>>;

export const authQueries = {
  all: (): readonly ['auth'] => ['auth'] as const,

  session: (): SessionOptions =>
    queryOptions({
      queryKey: ['auth', 'session'] as const,
      queryFn: ({ signal }) => fetchSession(signal),
      staleTime: Infinity,
    }),
};
