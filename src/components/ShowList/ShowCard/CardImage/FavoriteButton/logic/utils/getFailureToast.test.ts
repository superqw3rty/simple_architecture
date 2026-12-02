import { describe, expect, it } from 'vitest';
import { ApiError } from '@/api';
import { FAILURE_TEXT, LIMIT_TEXT } from '../../constants';
import { getFailureToast } from './getFailureToast';

describe('getFailureToast', () => {
  it('tells that the list is full on 409', () => {
    expect(getFailureToast(new ApiError('limit', 409))).toEqual({
      kind: 'error',
      text: LIMIT_TEXT,
    });
  });

  it.each([new ApiError('down', 502), new ApiError('offline', 0), new Error('boom'), 'oops'])(
    'gives the general text for any other failure: %s',
    (error) => {
      expect(getFailureToast(error)).toEqual({ kind: 'error', text: FAILURE_TEXT });
    },
  );
});
