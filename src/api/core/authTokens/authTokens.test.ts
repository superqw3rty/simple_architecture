import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearAuthTokens, getAuthTokens, setAuthTokens } from './authTokens';

import type { TokenPair } from '#shared';

const PAIR: TokenPair = { accessToken: 'access-1', refreshToken: 'refresh-1' };
const OTHER: TokenPair = { accessToken: 'access-2', refreshToken: 'refresh-2' };

const denied = (): never => {
  throw new Error('denied');
};

// The module picks its own storage key, so the tests learn it instead of hard-coding it.
const storageKey = (): string => {
  setAuthTokens(PAIR);
  const key = localStorage.key(0);

  if (key === null) {
    throw new Error('setAuthTokens wrote nothing to localStorage');
  }

  return key;
};

describe('auth tokens', () => {
  beforeEach(() => {
    localStorage.clear();
    clearAuthTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('has no tokens at first', () => {
    expect(getAuthTokens()).toBeNull();
  });

  it('returns the pair it was given and keeps it in one record', () => {
    setAuthTokens(PAIR);

    expect(getAuthTokens()).toEqual(PAIR);
    expect(localStorage).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(storageKey()) ?? 'null')).toEqual(PAIR);
  });

  it('reads a pair written by another tab', () => {
    localStorage.setItem(storageKey(), JSON.stringify(OTHER));

    expect(getAuthTokens()).toEqual(OTHER);
  });

  it('replaces the pair on the next set', () => {
    setAuthTokens(PAIR);
    setAuthTokens(OTHER);

    expect(getAuthTokens()).toEqual(OTHER);
    expect(localStorage).toHaveLength(1);
  });

  it('forgets the pair on clear', () => {
    setAuthTokens(PAIR);
    clearAuthTokens();

    expect(getAuthTokens()).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it('signs out when another tab clears the storage: memory does not bring the pair back', () => {
    setAuthTokens(PAIR);
    localStorage.clear();

    expect(getAuthTokens()).toBeNull();
  });

  it.each([
    '{oops',
    'null',
    '42',
    '[]',
    '{}',
    '{"accessToken":"a"}',
    '{"refreshToken":"r"}',
    '{"accessToken":"","refreshToken":"r"}',
    '{"accessToken":"a","refreshToken":""}',
    '{"accessToken":1,"refreshToken":"r"}',
    '{"accessToken":"a","refreshToken":null}',
  ])('treats the stored value %j as no tokens', (stored) => {
    localStorage.setItem(storageKey(), stored);

    expect(getAuthTokens()).toBeNull();
  });

  describe('when the storage is unavailable', () => {
    it('serves the pair from memory when reading fails', () => {
      setAuthTokens(PAIR);
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);

      expect(getAuthTokens()).toEqual(PAIR);
    });

    it('keeps the pair in memory when writing fails, without throwing', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);

      expect(() => {
        setAuthTokens(PAIR);
      }).not.toThrow();
      expect(getAuthTokens()).toEqual(PAIR);
    });

    it('clears without throwing and forgets the pair in memory', () => {
      setAuthTokens(PAIR);
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(denied);
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);

      expect(clearAuthTokens).not.toThrow();
      expect(getAuthTokens()).toBeNull();
    });
  });
});
