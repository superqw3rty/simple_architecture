import { beforeEach, describe, expect, it } from 'vitest';
import { listFavorites, putFavorite, resetFavorites } from '#server/entities/favorites/index.ts';
import type { Show } from '#shared';
import { removeFromFavorites } from './removeFromFavorites.ts';

const ALICE = 'alice';
const BOB = 'bob';

const show = (id: number): Show => ({ id, name: `Show ${id}` }) as Show;

describe('removeFromFavorites', () => {
  beforeEach(() => {
    resetFavorites();
    putFavorite(ALICE, show(1));
    putFavorite(ALICE, show(2));
  });

  it('removes the show and reports what is left', () => {
    expect(removeFromFavorites(ALICE, 1)).toEqual({ isFavorite: false, count: 1 });
    expect(listFavorites(ALICE).map((item) => item.id)).toEqual([2]);
  });

  it('is idempotent: removing a missing show gives the same answer', () => {
    removeFromFavorites(ALICE, 1);

    expect(removeFromFavorites(ALICE, 1)).toEqual({ isFavorite: false, count: 1 });
  });

  it('does not touch another browser', () => {
    putFavorite(BOB, show(1));

    removeFromFavorites(BOB, 1);

    expect(listFavorites(ALICE)).toHaveLength(2);
  });
});
