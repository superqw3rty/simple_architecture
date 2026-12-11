import type { Session } from '#shared';
import { request } from '../../core/http';

export function fetchSession(signal?: AbortSignal): Promise<Session> {
  return request<Session>('/api/auth/session', { signal });
}
