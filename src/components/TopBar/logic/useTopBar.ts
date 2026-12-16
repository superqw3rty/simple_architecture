import type { RefObject } from 'react';

import { useSession } from '@/logic/hooks/useSession';

import type { TopBarProps } from '../TopBar';
import { useFocusSignIn } from './hooks/useFocusSignIn';

// plain: Brand and the link only. expanded: the slot fills the screen below them (start screen).
// inline: the slot sits in the bar between them; below tablet it drops under the brand row.
type TopBarLayout = 'plain' | 'expanded' | 'inline';

interface UseTopBarResult {
  layout: TopBarLayout;
  hasSlot: boolean;
  // From which screen the "Favorites" label shows: next to the search field it needs desktop width.
  linkLabelFrom: 'tablet' | 'desktop';
  // Signed in: the account block and "Favorites". Guest: "Sign in". Unknown session: neither.
  hasAccount: boolean;
  hasSignIn: boolean;
  signInRef: RefObject<HTMLAnchorElement | null>;
}

export function useTopBar({
  children,
  isExpanded = false,
  isLinksVisible = true,
}: TopBarProps): UseTopBarResult {
  const { isSignedIn, isGuest } = useSession();
  const signInRef = useFocusSignIn();
  const hasSlot = children !== undefined && children !== null;
  const layout: TopBarLayout = !hasSlot ? 'plain' : isExpanded ? 'expanded' : 'inline';

  return {
    layout,
    hasSlot,
    linkLabelFrom: layout === 'inline' ? 'desktop' : 'tablet',
    hasAccount: isLinksVisible && isSignedIn,
    hasSignIn: isLinksVisible && isGuest,
    signInRef,
  };
}
