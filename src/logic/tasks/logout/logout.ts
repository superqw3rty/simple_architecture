import { logout as apiLogout } from '@/api';

import { applySession } from '../applySession';

// The user taps "Log out". Never rejects (D-86).
export async function logout(): Promise<void> {
  try {
    await apiLogout();
  } catch {
    // Nothing to report: @/api forgets the tokens even when the request fails, so the user has left.
  }

  // Only after the request: a refetch before it would still carry the old token.
  await applySession(null);
}
