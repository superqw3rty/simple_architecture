import { useEffect, useRef, useState, type RefObject } from 'react';
import { useRouter } from '@tanstack/react-router';

// The h1 of a page, focused when the page opens after a move from another page: a screen
// reader starts reading there, and Tab goes on from the top (docs/ai/accessibility.md).
// On the first load the browser starts at the top anyway, so nothing is focused.
// The heading needs tabIndex={-1} and no focus ring (focused from code, not by Tab).
export function usePageHeading(): RefObject<HTMLHeadingElement | null> {
  const ref = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  // Read once, when the page mounts: had another location finished loading before it?
  const [isNavigation] = useState(() => router.state.resolvedLocation !== undefined);

  useEffect(() => {
    if (isNavigation) {
      ref.current?.focus();
    }
  }, [isNavigation]);

  return ref;
}
