import type { LOGIN_ERROR } from './constants';

export interface LoginResult {
  error: (typeof LOGIN_ERROR)[keyof typeof LOGIN_ERROR] | null;
}
