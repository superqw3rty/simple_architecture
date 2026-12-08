import { beforeEach, describe, expect, it } from 'vitest';
import { resetRefreshTokens } from '#server/entities/refreshTokens/index.ts';
import { UnauthorizedError } from '#server/error.ts';
import { issueTokens } from '../issueTokens/index.ts';
import { refreshSession } from '../refreshSession/index.ts';
import { logout } from './logout.ts';

const EMAIL = 'alice@mail.com';

describe('logout', () => {
  beforeEach(() => {
    resetRefreshTokens();
  });

  it('revokes the refresh token', async () => {
    const { refreshToken } = await issueTokens(EMAIL);

    await logout(refreshToken);

    await expect(refreshSession(refreshToken)).rejects.toThrow(UnauthorizedError);
  });

  it('keeps the other sign-ins of the user', async () => {
    const laptop = await issueTokens(EMAIL);
    const phone = await issueTokens(EMAIL);

    await logout(laptop.refreshToken);

    await expect(refreshSession(phone.refreshToken)).resolves.toBeDefined();
  });

  it('does not fail twice or on junk', async () => {
    const { refreshToken } = await issueTokens(EMAIL);
    await logout(refreshToken);

    await expect(logout(refreshToken)).resolves.toBeUndefined();
    await expect(logout('garbage')).resolves.toBeUndefined();
  });
});
