import { describe, expect, it } from 'vitest';
import { formatFavoritesCount } from './formatFavoritesCount';

describe('formatFavoritesCount', () => {
  it.each([
    [1, '1 show'],
    [2, '2 shows'],
    [0, '0 shows'],
    [11, '11 shows'],
  ])('writes %i as "%s"', (count, text) => {
    expect(formatFavoritesCount(count)).toBe(text);
  });
});
