import { describe, expect, it } from 'vitest';

import { parseLoginSearch } from './parseLoginSearch';

describe('parseLoginSearch', () => {
  it.each(['/', '/favorites', '/?q=murder&page=2'])('keeps the internal path %s', (redirect) => {
    expect(parseLoginSearch({ redirect })).toEqual({ redirect });
  });

  it.each([
    '//evil.example',
    '/\\evil.example',
    'https://evil.example',
    'javascript:alert(1)',
    'favorites',
    '',
    42,
    true,
    null,
    ['/favorites'],
    undefined,
  ])('drops %j', (redirect) => {
    expect(parseLoginSearch({ redirect })).toStrictEqual({ redirect: undefined });
  });

  // The router lays the result over the raw search: a missing key would let the raw value through.
  it('returns the key even when the address has no redirect', () => {
    expect(parseLoginSearch({})).toStrictEqual({ redirect: undefined });
  });
});
