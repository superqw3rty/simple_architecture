import { describe, expect, it } from 'vitest';

import { SEARCH_STATE } from '@/pages/ShowsExplorer/MainContent/constants';

import { getAnnouncement } from './getAnnouncement';

const base = { term: 'murder', count: 0 };

describe('getAnnouncement', () => {
  it('says nothing while idle', () => {
    expect(getAnnouncement({ ...base, term: '', state: SEARCH_STATE.idle })).toBe('');
  });

  it('announces the search in flight', () => {
    expect(getAnnouncement({ ...base, state: SEARCH_STATE.loading })).toBe(
      'Searching for “murder”…',
    );
  });

  it('announces the error with what to do', () => {
    expect(getAnnouncement({ ...base, state: SEARCH_STATE.error })).toBe(
      'The reel snapped. We couldn’t reach TVmaze. Check your connection and try again.',
    );
  });

  it('announces the number of shows found', () => {
    expect(getAnnouncement({ ...base, state: SEARCH_STATE.list, count: 10 })).toBe(
      '10 shows for “murder”',
    );
  });

  it('announces an empty result', () => {
    expect(getAnnouncement({ ...base, state: SEARCH_STATE.empty })).toBe('No shows for “murder”');
  });
});
