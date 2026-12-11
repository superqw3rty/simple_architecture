import type { LoginResponse } from '#shared';
import { issueTokens } from '../issueTokens/index.ts';
import { normalizeEmail } from './utils/normalizeEmail/index.ts';

// No password and no sign-up: the first sign-in with a new email is the registration (D-88).
export async function login(rawEmail: unknown): Promise<LoginResponse> {
  const email = normalizeEmail(rawEmail);

  return { ...(await issueTokens(email)), user: { email } };
}
