import { beforeEach, describe, expect, it } from 'vitest';
import { putFavorite, resetFavorites } from '#server/entities/favorites/index.ts';
import type { Show } from '#shared';
import { getFavorites } from './getFavorites.ts';

const show = (id: number): Show => ({ id, name: `Show ${id}` }) as Show;

describe('getFavorites', () => {
  beforeEach(() => {
    resetFavorites();
  });

  it('gives an empty list to a browser that has starred nothing', () => {
    expect(getFavorites('alice')).toEqual({ items: [], count: 0 });
  });

  it('lists in the order added with the count', () => {
    putFavorite('alice', show(1));
    putFavorite('alice', show(2));

    const list = getFavorites('alice');

    expect(list.items.map((item) => item.id)).toEqual([1, 2]);
    expect(list.count).toBe(2);
  });
});
