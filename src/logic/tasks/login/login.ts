import { isInvalidEmailError, login as apiLogin } from '@/api';

import { applySession } from '../applySession';
import { LOGIN_ERROR } from './constants';
import type { LoginResult } from './types';

import type { User } from '#shared';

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
