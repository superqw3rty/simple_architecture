import type { Show } from '#shared';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  listFavorites,
  resetFavorites,
  countFavorites,
  isFavorite,
  putFavorite,
  deleteFavorite,
} from './favorites.ts';

const ALICE = 'alice';
const BOB = 'bob';

const show = (id: number): Show => ({
  id,
  name: `Show ${id}`,
  genres: [],
  imageUrl: null,
  rating: null,
  year: null,
  language: null,
  status: null,
  summary: '',
});

const ids = (clientId: string): number[] => listFavorites(clientId).map((item) => item.id);

describe('favorites', () => {
  beforeEach(() => {
    resetFavorites();
  });

  it('is empty for a browser it has never seen', () => {
    expect(listFavorites(ALICE)).toEqual([]);
    expect(countFavorites(ALICE)).toBe(0);
    expect(isFavorite(ALICE, 1)).toBe(false);
  });

  it('lists in the order shows were added, not by id', () => {
    putFavorite(ALICE, show(30));
    putFavorite(ALICE, show(10));
    putFavorite(ALICE, show(20));

    expect(ids(ALICE)).toEqual([30, 10, 20]);
    expect(countFavorites(ALICE)).toBe(3);
    expect(isFavorite(ALICE, 10)).toBe(true);
  });

  it('keeps one entry per show', () => {
    putFavorite(ALICE, show(1));
    putFavorite(ALICE, show(1));

    expect(countFavorites(ALICE)).toBe(1);
  });

  it('deletes a show, and deleting a missing one is fine', () => {
    putFavorite(ALICE, show(1));
    putFavorite(ALICE, show(2));

    deleteFavorite(ALICE, 1);
    deleteFavorite(ALICE, 1);
    deleteFavorite(BOB, 1);

    expect(ids(ALICE)).toEqual([2]);
    expect(isFavorite(ALICE, 1)).toBe(false);
  });

  it('keeps the lists of two browsers apart', () => {
    putFavorite(ALICE, show(1));
    putFavorite(BOB, show(2));

    deleteFavorite(BOB, 2);

    expect(ids(ALICE)).toEqual([1]);
    expect(ids(BOB)).toEqual([]);
  });

  it('forgets everything on reset', () => {
    putFavorite(ALICE, show(1));
    resetFavorites();

    expect(countFavorites(ALICE)).toBe(0);
  });
});
