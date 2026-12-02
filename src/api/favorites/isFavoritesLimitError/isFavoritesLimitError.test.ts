import { describe, expect, it } from 'vitest';
import { ApiError } from '../../core/ApiError';
import { isFavoritesLimitError } from './isFavoritesLimitError';

describe('isFavoritesLimitError', () => {
  it('is true for the 409 the server sends when the list is full', () => {
    expect(isFavoritesLimitError(new ApiError('limit', 409))).toBe(true);
  });

  it.each([new ApiError('down', 502), new ApiError('offline', 0), new Error('boom'), 'oops'])(
    'is false for any other failure: %s',
    (error) => {
      expect(isFavoritesLimitError(error)).toBe(false);
    },
  );
});
