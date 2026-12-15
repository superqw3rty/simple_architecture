import { request } from '../../core/http';

import type { Session } from '#shared';

export function fetchSession(signal?: AbortSignal): Promise<Session> {
  return request<Session>('/api/auth/session', { signal });
}
