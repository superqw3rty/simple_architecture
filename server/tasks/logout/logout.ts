import { deleteRefreshToken } from '#server/entities/refreshTokens/index.ts';
import { verifyRefreshToken } from '#server/token/index.ts';

// Revokes the refresh token. Idempotent and never throws on a bad one: signing out when
// already signed out is not an error, and the client drops its tokens anyway.
export async function logout(refreshToken: string): Promise<void> {
  const claims = await verifyRefreshToken(refreshToken);

  if (claims !== null) {
    deleteRefreshToken(claims.jti);
  }
}
