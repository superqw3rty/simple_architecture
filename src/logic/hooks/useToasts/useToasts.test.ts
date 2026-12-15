import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { dismissToast, showToast } from '@/stores/toasts';
import { resetToasts } from '@/stores/toasts/toasts';

import { useToasts } from './useToasts';

beforeEach(resetToasts);

describe('useToasts', () => {
  it('starts with an empty queue', () => {
    const { result } = renderHook(useToasts);

    expect(result.current).toEqual([]);
  });

  it('shows a toast added after the first render and drops it once dismissed', () => {
    const { result } = renderHook(useToasts);

    let id = 0;
    act(() => {
      id = showToast('added', 'Added');
    });
    expect(result.current).toEqual([{ id, kind: 'added', text: 'Added' }]);

    act(() => dismissToast(id));
    expect(result.current).toEqual([]);
  });

  it('shows what was queued before the component mounted', () => {
    showToast('error', 'Failed');

    const { result } = renderHook(useToasts);

    expect(result.current).toHaveLength(1);
  });
});
