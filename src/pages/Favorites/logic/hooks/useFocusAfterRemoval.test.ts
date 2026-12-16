import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useFocusAfterRemoval } from './useFocusAfterRemoval';

const heading = document.createElement('h1');
heading.tabIndex = -1;
const other = document.createElement('button');
const target = { current: heading };

afterEach(() => {
  heading.remove();
  other.remove();
});

function mount(): { rerender: (count: number) => void } {
  document.body.append(heading, other);
  const { rerender } = renderHook(({ count }) => useFocusAfterRemoval(target, count), {
    initialProps: { count: 3 },
  });
  return { rerender: (count) => rerender({ count }) };
}

describe('useFocusAfterRemoval', () => {
  it('moves focus to the target when a card went away and focus fell to the body', () => {
    const { rerender } = mount();

    rerender(2);

    expect(document.activeElement).toBe(heading);
  });

  it('leaves focus alone when something else holds it', () => {
    const { rerender } = mount();
    other.focus();

    rerender(2);

    expect(document.activeElement).toBe(other);
  });

  it('does nothing when the list did not get shorter', () => {
    const { rerender } = mount();

    rerender(3);
    rerender(4);

    expect(document.activeElement).toBe(document.body);
  });
});
