import { describe, expect, it } from 'vitest';
import { parseTtl } from './parseTtl.ts';

const FALLBACK = 900;

describe('parseTtl', () => {
  it.each([
    ['20', 20],
    ['3600', 3600],
    [' 20 ', 20],
  ])('reads %o as %i seconds', (value, seconds) => {
    expect(parseTtl(value, FALLBACK)).toBe(seconds);
  });

  it.each([undefined, '', '   ', 'abc', '20s', '0', '-5', '1.5', 'Infinity', 'NaN'])(
    'falls back on %o',
    (value) => {
      expect(parseTtl(value, FALLBACK)).toBe(FALLBACK);
    },
  );
});
