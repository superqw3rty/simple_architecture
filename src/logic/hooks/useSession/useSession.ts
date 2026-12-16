import { useQuery } from '@tanstack/react-query';

import { authQueries } from '@/api';

import type { User } from '#shared';

interface UseSessionResult {
  user: User | null;
  isSignedIn: boolean;
  isLoading: boolean;
}

export function useSession(): UseSessionResult {
  const { data, isLoading } = useQuery(authQueries.session());
  const user = data?.user ?? null;

  return { user, isSignedIn: user !== null, isLoading };
}
