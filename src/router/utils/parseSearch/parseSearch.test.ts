import { describe, expect, it } from 'vitest';

import { parseSearch } from './parseSearch';

// toEqual treats a key set to undefined as missing: { q: 'a', page: undefined } equals { q: 'a' }.
describe('parseSearch', () => {
  it('keeps a valid search as is', () => {
    expect(parseSearch({ q: 'murder', genre: 'Comedy', page: 2 })).toEqual({
      q: 'murder',
      genre: 'Comedy',
      page: 2,
    });
  });

  it('returns every key, so a dropped value overrides the raw one', () => {
    expect(parseSearch({ page: 'abc' })).toStrictEqual({
      q: undefined,
      genre: undefined,
      page: undefined,
    });
  });

  it('trims the text and drops empty strings', () => {
    expect(parseSearch({ q: '  murder ', genre: '   ' })).toEqual({ q: 'murder' });
  });

  it('turns a number or a boolean the router decoded back into text', () => {
    expect(parseSearch({ q: 24, genre: 1 })).toEqual({ q: '24', genre: '1' });
    expect(parseSearch({ q: true, genre: false })).toEqual({ q: 'true', genre: 'false' });
  });

  it('drops values that are not text', () => {
    expect(parseSearch({ q: ['a'], genre: { name: 'Crime' }, page: true })).toEqual({});
  });

  it('reads the page from a number or a numeric string', () => {
    expect(parseSearch({ page: 3 })).toEqual({ page: 3 });
    expect(parseSearch({ page: '4' })).toEqual({ page: 4 });
  });

  it('drops page 1, broken and out-of-range pages', () => {
    for (const page of [1, 0, -2, 2.5, 'abc', '', ' ', null, Number.NaN]) {
      expect(parseSearch({ page })).toEqual({});
    }
  });
});
