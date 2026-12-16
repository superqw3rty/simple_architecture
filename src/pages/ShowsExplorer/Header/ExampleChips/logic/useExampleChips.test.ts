import { act, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderHookWithRouter } from '@/router/testing';

import { useExampleChips } from './useExampleChips';

afterEach(cleanup);

describe('useExampleChips', () => {
  it('searches the example at once, as a new history entry, and keeps focus in the field', async () => {
    const focus = vi.fn();
    const inputRef = { current: { focus } as unknown as HTMLInputElement };
    const { result, router } = await renderHookWithRouter(() => useExampleChips({ inputRef }));
    const entries = router.history.length;

    await act(async () =>
      result.current.chips.find((chip) => chip.label === 'Batman')?.onClick?.(),
    );

    expect(router.state.location.search).toEqual({ q: 'Batman' });
    expect(router.history.length).toBe(entries + 1);
    expect(focus).toHaveBeenCalledOnce();
  });

  it('gives the chips plain-button semantics and a group label id', async () => {
    const { result } = await renderHookWithRouter(() =>
      useExampleChips({ inputRef: { current: null } }),
    );

    expect(result.current.labelId).not.toBe('');
    expect(result.current.chips.every((chip) => chip.isActive === undefined)).toBe(true);
  });
});
