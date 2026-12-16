import { useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';

import { useSession } from '@/logic/hooks/useSession';

// Guards a page for signed-in users (D-92): a guest goes to the login page and comes back
// to `redirect`. Only a known guest: an unknown session must not throw a user out.
export function useRequireSignIn(redirect: string): void {
  const { isGuest } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (isGuest) {
      // replace: "Back" must not return to the closed page and bounce here again.
      void navigate({ to: '/login', search: { redirect }, replace: true });
    }
  }, [isGuest, redirect, navigate]);
}
