import { takeRefreshToken } from '#server/entities/refreshTokens/index.ts';
import { UnauthorizedError } from '#server/error.ts';
import { verifyRefreshToken } from '#server/token/index.ts';
import type { TokenPair } from '#shared';
import { issueTokens } from '../issueTokens/index.ts';

// Rotation (D-88): a refresh token buys one new pair. The signature and `exp` are checked first,
// so junk never reaches the store.
export async function refreshSession(refreshToken: string): Promise<TokenPair> {
  const claims = await verifyRefreshToken(refreshToken);
  const userId = claims === null ? null : takeRefreshToken(claims.jti);

  if (claims === null || userId === null || userId !== claims.email) {
    throw new UnauthorizedError('Session expired');
  }

  return issueTokens(userId);
}
