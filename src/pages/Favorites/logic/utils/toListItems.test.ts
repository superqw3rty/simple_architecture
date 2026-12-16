import { describe, expect, it } from 'vitest';

import type { Show } from '@/types/show';

import { toListItems } from './toListItems';

const show: Show = {
  id: 1,
  name: 'Murder',
  genres: ['Crime'],
  imageUrl: null,
  rating: 8,
  year: 2014,
  language: 'English',
  status: 'Ended',
  summary: '',
};

describe('toListItems', () => {
  it('marks every show as a favorite and keeps the rest', () => {
    expect(toListItems([show, { ...show, id: 2 }])).toEqual([
      { ...show, isFavorite: true },
      { ...show, id: 2, isFavorite: true },
    ]);
  });

  it('gives an empty list for no shows', () => {
    expect(toListItems([])).toEqual([]);
  });
});
