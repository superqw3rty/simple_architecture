import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getSnapshot, showToast } from '@/stores/toasts';
import { resetToasts } from '@/stores/toasts/toasts';

import { AUTO_HIDE_MS } from '../constants';
import { useToast } from './useToast';

beforeEach(() => {
  resetToasts();
  vi.useFakeTimers();
});

afterEach(() => vi.useRealTimers());

describe('useToast', () => {
  it('gives the kind and the text of the toast', () => {
    const toast = { id: 1, kind: 'removed', text: 'Removed' } as const;

    const { result } = renderHook(() => useToast({ toast }));

    expect(result.current).toEqual({ kind: 'removed', text: 'Removed' });
  });

  it('hides the toast once its time is up, not before', () => {
    const id = showToast('added', 'Added');
    renderHook(() => useToast({ toast: { id, kind: 'added', text: 'Added' } }));

    vi.advanceTimersByTime(AUTO_HIDE_MS.added - 1);
    expect(getSnapshot()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(getSnapshot()).toHaveLength(0);
  });

  it('keeps an error on screen longer than a confirmation', () => {
    expect(AUTO_HIDE_MS.error).toBeGreaterThan(AUTO_HIDE_MS.added);
  });

  it('stops the timer when the toast goes away earlier', () => {
    const id = showToast('added', 'Added');
    const { unmount } = renderHook(() => useToast({ toast: { id, kind: 'added', text: 'Added' } }));
    const other = showToast('error', 'Other');

    unmount();
    vi.advanceTimersByTime(AUTO_HIDE_MS.added);

    expect(getSnapshot().map((toast) => toast.id)).toEqual([id, other]);
  });
});
