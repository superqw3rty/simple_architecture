import { useNavigate, useRouter } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import { useSession } from '@/logic/hooks/useSession';
import { logout } from '@/logic/tasks/logout';
import { showToast } from '@/stores/toasts';

import { SIGNED_OUT_TEXT } from '../constants';

interface UseAccountResult {
  email: string;
  isPending: boolean;
  onLogout: () => void;
}

export function useAccount(): UseAccountResult {
  const { user } = useSession();
  const router = useRouter();
  const navigate = useNavigate();
  const [isPending, setIsPending] = useState(false);

  const onLogout = useCallback((): void => {
    // The button stays focusable while it waits, so a second press has to be ignored here.
    if (isPending) {
      return;
    }

    setIsPending(true);

    const leave = async (): Promise<void> => {
      // Leave the closed page first: its guard would send the new guest to the login page.
      if (router.state.location.pathname === '/favorites') {
        await navigate({ to: '/' });
      }

      await logout();
      showToast('removed', SIGNED_OUT_TEXT);
    };

    // The task never rejects (D-86).
    void leave().finally(() => setIsPending(false));
  }, [isPending, router, navigate]);

  return { email: user?.email ?? '', isPending, onLogout };
}
