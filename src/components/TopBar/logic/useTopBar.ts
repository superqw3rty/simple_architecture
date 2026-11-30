import type { TopBarProps } from '../TopBar';

// plain: Brand and the link only. expanded: the slot fills the screen below them (start screen).
// inline: the slot sits in the bar between them; below tablet it drops under the brand row.
type TopBarLayout = 'plain' | 'expanded' | 'inline';

interface UseTopBarResult {
  layout: TopBarLayout;
  hasSlot: boolean;
  // From which screen the "Favorites" label shows: next to the search field it needs desktop width.
  linkLabelFrom: 'tablet' | 'desktop';
}

export function useTopBar({ children, isExpanded = false }: TopBarProps): UseTopBarResult {
  const hasSlot = children !== undefined && children !== null;
  const layout: TopBarLayout = !hasSlot ? 'plain' : isExpanded ? 'expanded' : 'inline';

  return {
    layout,
    hasSlot,
    linkLabelFrom: layout === 'inline' ? 'desktop' : 'tablet',
  };
}
