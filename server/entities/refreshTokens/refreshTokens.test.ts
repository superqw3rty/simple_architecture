import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteRefreshToken,
  MAX_REFRESH_TOKENS,
  putRefreshToken,
  resetRefreshTokens,
  takeRefreshToken,
} from './refreshTokens.ts';

const fill = (count: number): void => {
  for (let index = 0; index < count; index += 1) {
    putRefreshToken(`jti-${index}`, `user-${index}`);
  }
};

describe('refreshTokens', () => {
  beforeEach(() => {
    resetRefreshTokens();
  });

  it('gives the user of a token once', () => {
    putRefreshToken('a', 'alice@mail.com');

    expect(takeRefreshToken('a')).toBe('alice@mail.com');
    expect(takeRefreshToken('a')).toBeNull();
  });

  it('knows nothing about an unknown jti', () => {
    expect(takeRefreshToken('nope')).toBeNull();
  });

  it('keeps the tokens of one user apart', () => {
    putRefreshToken('laptop', 'alice@mail.com');
    putRefreshToken('phone', 'alice@mail.com');

    deleteRefreshToken('laptop');

    expect(takeRefreshToken('laptop')).toBeNull();
    expect(takeRefreshToken('phone')).toBe('alice@mail.com');
  });

  it('deletes an unknown jti without an error', () => {
    expect(() => deleteRefreshToken('nope')).not.toThrow();
  });

  it('keeps every token up to the cap', () => {
    fill(MAX_REFRESH_TOKENS);

    expect(takeRefreshToken('jti-0')).toBe('user-0');
  });

  it('drops only the oldest token past the cap', () => {
    fill(MAX_REFRESH_TOKENS + 1);

    expect(takeRefreshToken('jti-0')).toBeNull();
    expect(takeRefreshToken('jti-1')).toBe('user-1');
    expect(takeRefreshToken(`jti-${MAX_REFRESH_TOKENS}`)).toBe(`user-${MAX_REFRESH_TOKENS}`);
  });

  it('forgets everything on reset', () => {
    putRefreshToken('a', 'alice@mail.com');

    resetRefreshTokens();

    expect(takeRefreshToken('a')).toBeNull();
  });
});
