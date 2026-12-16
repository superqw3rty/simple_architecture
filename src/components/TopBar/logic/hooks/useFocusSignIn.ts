import { type RefObject, useEffect, useRef } from 'react';

import { useSession } from '@/logic/hooks/useSession';

// "Log out" goes away with the account block and the focus falls to <body>: the "Sign in" link
// that took its place gets it. A focus the user has already moved elsewhere is left alone.
export function useFocusSignIn(): RefObject<HTMLAnchorElement | null> {
  const ref = useRef<HTMLAnchorElement>(null);
  const { isSignedIn, isGuest } = useSession();
  const wasSignedIn = useRef(isSignedIn);

  useEffect(() => {
    if (isGuest && wasSignedIn.current && document.activeElement === document.body) {
      ref.current?.focus();
    }

    wasSignedIn.current = isSignedIn;
  }, [isSignedIn, isGuest]);

  return ref;
}
