import { describe, expect, it } from 'vitest';

import { formatFavoritesCount } from './formatFavoritesCount';

describe('formatFavoritesCount', () => {
  it.each([
    [1, '1 saved show'],
    [2, '2 saved shows'],
    [0, '0 saved shows'],
    [11, '11 saved shows'],
  ])('writes %i as "%s"', (count, text) => {
    expect(formatFavoritesCount(count)).toBe(text);
  });
});
