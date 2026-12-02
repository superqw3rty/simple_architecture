import { describe, expect, it } from 'vitest';
import { getResultToast } from './getResultToast';

describe('getResultToast', () => {
  it('confirms an added show by its name', () => {
    expect(getResultToast(true, 'Murder')).toEqual({
      kind: 'added',
      text: 'Added “Murder” to favorites',
    });
  });

  it('confirms a removed show by its name', () => {
    expect(getResultToast(false, 'Murder')).toEqual({
      kind: 'removed',
      text: 'Removed “Murder” from favorites',
    });
  });

  it('calls a show without a name Untitled, as its card does', () => {
    expect(getResultToast(true, '').text).toBe('Added “Untitled” to favorites');
  });
});
