import type { LoginResult } from '@/logic/tasks/login';

export const ERROR_TEXT: Record<NonNullable<LoginResult['error']>, string> = {
  invalidEmail: 'Enter a valid email address.',
  failed: 'Couldn’t sign in. Please try again.',
};
