import { describe, expect, it } from 'vitest';

import { TOGGLE_FAVORITE_ERROR } from '@/logic/tasks/toggleFavorite';

import { FAILURE_TEXT, LIMIT_TEXT, SIGNED_OUT_TEXT } from '../../constants';
import { getResultToast } from './getResultToast';

describe('getResultToast', () => {
  it('confirms an added show by its name', () => {
    expect(getResultToast({ isFavorite: true, error: null }, 'Murder')).toEqual({
      kind: 'added',
      text: 'Added “Murder” to favorites',
    });
  });

  it('confirms a removed show by its name', () => {
    expect(getResultToast({ isFavorite: false, error: null }, 'Murder')).toEqual({
      kind: 'removed',
      text: 'Removed “Murder” from favorites',
    });
  });

  it('calls a show without a name Untitled, as its card does', () => {
    expect(getResultToast({ isFavorite: true, error: null }, '').text).toBe(
      'Added “Untitled” to favorites',
    );
  });

  it('tells that the list is full', () => {
    const result = { isFavorite: false, error: TOGGLE_FAVORITE_ERROR.limit };

    expect(getResultToast(result, 'Murder')).toEqual({ kind: 'error', text: LIMIT_TEXT });
  });

  it('asks to sign in again when the session is over', () => {
    const result = { isFavorite: false, error: TOGGLE_FAVORITE_ERROR.signedOut };

    expect(getResultToast(result, 'Murder')).toEqual({ kind: 'error', text: SIGNED_OUT_TEXT });
  });

  it('gives the general text for any other failure', () => {
    const result = { isFavorite: true, error: TOGGLE_FAVORITE_ERROR.failed };

    expect(getResultToast(result, 'Murder')).toEqual({ kind: 'error', text: FAILURE_TEXT });
  });
});
