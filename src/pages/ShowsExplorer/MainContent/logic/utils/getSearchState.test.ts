import { describe, expect, it } from 'vitest';

import { SEARCH_STATE } from '../../constants';
import { getSearchState } from './getSearchState';

describe('getSearchState', () => {
  it('is idle without a term, whatever the query says', () => {
    expect(getSearchState({ term: '', status: 'pending', count: null })).toBe(SEARCH_STATE.idle);
  });

  it('is loading while the first answer for the term is on its way', () => {
    expect(getSearchState({ term: 'murder', status: 'pending', count: null })).toBe(
      SEARCH_STATE.loading,
    );
  });

  it('is an error when the search failed and there is nothing to show', () => {
    expect(getSearchState({ term: 'murder', status: 'error', count: null })).toBe(
      SEARCH_STATE.error,
    );
  });

  it.each([
    [10, SEARCH_STATE.list],
    [0, SEARCH_STATE.empty],
  ])('keeps the last answer (%i shows) when a refetch failed', (count, state) => {
    expect(getSearchState({ term: 'murder', status: 'error', count })).toBe(state);
  });

  it('is empty when the search found nothing', () => {
    expect(getSearchState({ term: 'murder', status: 'success', count: 0 })).toBe(
      SEARCH_STATE.empty,
    );
  });

  it('is a list when the search found shows', () => {
    expect(getSearchState({ term: 'murder', status: 'success', count: 10 })).toBe(
      SEARCH_STATE.list,
    );
  });
});
