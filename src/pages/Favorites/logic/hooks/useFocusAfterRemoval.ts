import { useLayoutEffect, useRef, type RefObject } from 'react';

// The star the user pressed leaves the DOM with its card, and the browser drops focus to <body>
// (docs/ai/accessibility.md). When the list got shorter and nothing holds focus, it goes to `target`.
// Layout effect: focus moves in the same frame, the user never sees the page start.
export function useFocusAfterRemoval(target: RefObject<HTMLElement | null>, count: number): void {
  const previous = useRef(count);

  useLayoutEffect(() => {
    const wasRemoved = count < previous.current;
    previous.current = count;
    if (wasRemoved && document.activeElement === document.body) {
      target.current?.focus();
    }
  }, [count, target]);
}
