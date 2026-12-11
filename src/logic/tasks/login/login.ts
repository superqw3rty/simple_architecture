import { login as apiLogin, isInvalidEmailError } from '@/api';
import { applySession } from '../applySession';
import type { User } from '#shared';
import type { LoginResult } from './types';
import { LOGIN_ERROR } from './constants';

export async function login(email: string): Promise<LoginResult> {
  let user: User;

  try {
    user = await apiLogin(email);
  } catch (error) {
    return { error: isInvalidEmailError(error) ? LOGIN_ERROR.invalidEmail : LOGIN_ERROR.failed };
  }

  await applySession(user);

  return { error: null };
}
