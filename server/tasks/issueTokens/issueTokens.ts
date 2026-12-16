import { putRefreshToken, type UserId } from '#server/entities/refreshTokens/index.ts';
import { signAccessToken, signRefreshToken } from '#server/token/index.ts';
import type { TokenPair } from '#shared';

// A new pair for a user. Its refresh token is remembered by jti, so it can be revoked (D-88).
export async function issueTokens(userId: UserId): Promise<TokenPair> {
  const jti = crypto.randomUUID();

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(userId),
    signRefreshToken(userId, jti),
  ]);

  putRefreshToken(jti, userId);

  return { accessToken, refreshToken };
}
