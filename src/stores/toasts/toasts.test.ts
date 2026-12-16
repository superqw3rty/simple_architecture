import { beforeEach, describe, expect, it, vi } from 'vitest';

import { dismissToast, getSnapshot, MAX_TOASTS, resetToasts, showToast, subscribe } from './toasts';

beforeEach(resetToasts);

describe('toasts store', () => {
  it('adds a toast to the end and returns its id', () => {
    const first = showToast('added', 'Added');
    const second = showToast('error', 'Failed');

    expect(second).toBeGreaterThan(first);
    expect(getSnapshot()).toEqual([
      { id: first, kind: 'added', text: 'Added' },
      { id: second, kind: 'error', text: 'Failed' },
    ]);
  });

  it('drops the oldest toast when there are too many', () => {
    const ids = Array.from({ length: MAX_TOASTS + 1 }, (_, index) =>
      showToast('added', `Toast ${index}`),
    );

    expect(getSnapshot().map((toast) => toast.id)).toEqual(ids.slice(1));
  });

  it('removes the toast with the given id and keeps the others', () => {
    const first = showToast('added', 'One');
    const second = showToast('removed', 'Two');

    dismissToast(first);

    expect(getSnapshot().map((toast) => toast.id)).toEqual([second]);
  });

  it('ignores an id that is not there', () => {
    showToast('added', 'One');
    const before = getSnapshot();

    dismissToast(999);

    expect(getSnapshot()).toBe(before);
  });

  it('tells subscribers about every change, until they unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    const id = showToast('added', 'One');
    dismissToast(id);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    showToast('added', 'Two');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('does not notify when dismissing an unknown id', () => {
    const listener = vi.fn();
    subscribe(listener);

    dismissToast(999);

    expect(listener).not.toHaveBeenCalled();
  });

  it('gives the same snapshot until something changes, and a new one after', () => {
    showToast('added', 'One');
    const snapshot = getSnapshot();

    expect(getSnapshot()).toBe(snapshot);

    showToast('added', 'Two');
    expect(getSnapshot()).not.toBe(snapshot);
  });
});
