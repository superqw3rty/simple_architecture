import { authQueries, favoriteQueries, queryClient, showQueries } from '@/api';

import type { User } from '#shared';

export async function applySession(user: User | null): Promise<void> {
  const { queryKey } = authQueries.session();

  await queryClient.cancelQueries({ queryKey });

  queryClient.setQueryData(queryKey, { user });

  queryClient.removeQueries({ queryKey: favoriteQueries.all() });
  await queryClient.invalidateQueries({ queryKey: showQueries.all() });
}
