import { useCallback, type MouseEvent } from 'react';
import { useCanGoBack, useRouter } from '@tanstack/react-router';

interface UseBackLinkResult {
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
}

// Going back returns the search the user came from, with its q, genre and page.
// Opened directly (a shared link, a new tab) there is nothing to go back to, so the link
// does what its href says: the start of the search. Ctrl/Cmd/Shift-click stays a link too.
export function useBackLink(): UseBackLinkResult {
  const canGoBack = useCanGoBack();
  const router = useRouter();

  const onClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>): void => {
      const isPlainClick =
        event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      if (!canGoBack || !isPlainClick) {
        return;
      }
      event.preventDefault();
      router.history.back();
    },
    [canGoBack, router],
  );

  return { onClick };
}
