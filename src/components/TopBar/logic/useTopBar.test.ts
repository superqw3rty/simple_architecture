import { renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';

import { useTopBar } from './useTopBar';

const slot = createElement('input');

describe('useTopBar', () => {
  it('shows only the brand and the link without a slot', () => {
    const { result } = renderHook(() => useTopBar({}));

    expect(result.current).toEqual({ layout: 'plain', hasSlot: false, linkLabelFrom: 'tablet' });
  });

  it('lets the slot fill the screen on the start screen', () => {
    const { result } = renderHook(() => useTopBar({ children: slot, isExpanded: true }));

    expect(result.current).toEqual({ layout: 'expanded', hasSlot: true, linkLabelFrom: 'tablet' });
  });

  it('puts the slot in the bar and shortens the link to its star below desktop', () => {
    const { result } = renderHook(() => useTopBar({ children: slot }));

    expect(result.current).toEqual({ layout: 'inline', hasSlot: true, linkLabelFrom: 'desktop' });
  });
});
