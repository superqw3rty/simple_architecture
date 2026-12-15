import { describe, expect, it } from 'vitest';

import { SEARCH_STATE } from '../../constants';
import { getSearchState } from './getSearchState';

describe('getSearchState', () => {
  it('is idle without a term, whatever the query says', () => {
    expect(getSearchState({ term: '', status: 'pending', count: 0 })).toBe(SEARCH_STATE.idle);
  });

  it('is loading while the first answer for the term is on its way', () => {
    expect(getSearchState({ term: 'murder', status: 'pending', count: 0 })).toBe(
      SEARCH_STATE.loading,
    );
  });

  it('is an error when the search failed', () => {
    expect(getSearchState({ term: 'murder', status: 'error', count: 0 })).toBe(SEARCH_STATE.error);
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
