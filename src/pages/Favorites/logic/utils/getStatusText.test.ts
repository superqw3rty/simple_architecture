import { describe, expect, it } from 'vitest';

import { LIST_STATE } from '@/constants/listState';

import { getStatusText } from './getStatusText';

describe('getStatusText', () => {
  it('says nothing while the list loads', () => {
    expect(getStatusText(LIST_STATE.loading, 0)).toBe('');
  });

  it('says what failed and what to do', () => {
    expect(getStatusText(LIST_STATE.error, 0)).toBe(
      'The reel snapped. We couldn’t load your favorites. Check your connection and try again.',
    );
  });

  it('says the list is empty, e.g. after the last show was removed', () => {
    expect(getStatusText(LIST_STATE.empty, 0)).toBe('No favorites yet');
  });

  it('counts the saved shows', () => {
    expect(getStatusText(LIST_STATE.list, 2)).toBe('2 saved shows');
  });
});
