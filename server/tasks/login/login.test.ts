import { beforeEach, describe, expect, it } from 'vitest';
import { resetRefreshTokens } from '#server/entities/refreshTokens/index.ts';
import { ValidationError } from '#server/error.ts';
import { verifyAccessToken } from '#server/token/index.ts';
import { login } from './login.ts';

describe('login', () => {
  beforeEach(() => {
    resetRefreshTokens();
  });

  it('signs in the normalized email', async () => {
    const response = await login(' Alice@Mail.COM ');

    expect(response.user).toEqual({ email: 'alice@mail.com' });
    expect(await verifyAccessToken(response.accessToken)).toBe('alice@mail.com');
    expect(response.refreshToken).not.toBe('');
  });

  it('rejects a bad email', async () => {
    await expect(login('alice')).rejects.toThrow(ValidationError);
  });
});
