import { describe, expect, it } from 'vitest';

import { parseSearch } from '../parseSearch';
import { searchSerialization } from './searchSerialization';

const { parseSearch: readUrl, stringifySearch: writeUrl } = searchSerialization;

describe('searchSerialization', () => {
  it('writes text as is, without JSON quotes', () => {
    expect(writeUrl({ q: '24', genre: 'Comedy', page: 2 })).toBe('?q=24&genre=Comedy&page=2');
  });

  it('leaves out undefined values', () => {
    expect(writeUrl({ q: 'murder', genre: undefined, page: undefined })).toBe('?q=murder');
  });

  it('does not run values through JSON', () => {
    expect(readUrl('?q=1e3&genre=null&page=2')).toEqual({ q: '1e3', genre: 'null', page: 2 });
  });

  it.each(['24', '1883', '1e3', '24.0', '007', '-0', 'true', 'false', 'null', '[1]', '"hi"'])(
    'keeps the term %s through a round trip with validateSearch',
    (term) => {
      expect(parseSearch(readUrl(writeUrl({ q: term }))).q).toBe(term);
    },
  );
});
