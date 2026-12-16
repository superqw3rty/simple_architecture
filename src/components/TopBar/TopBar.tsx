import type { FC, ReactNode } from 'react';

import { Brand } from './Brand';
import { FavoritesLink } from './FavoritesLink';
import { useTopBar } from './logic/useTopBar';

import styles from './TopBar.module.scss';

export interface TopBarProps {
  // The page's own part of the bar: the search field on the search page.
  children?: ReactNode;
  // The slot fills the screen under the bar: the start screen of the search.
  isExpanded?: boolean;
  isLinksVisible?: boolean;
}

export const TopBar: FC<TopBarProps> = ({ children, isExpanded, isLinksVisible = true }) => {
  const { layout, hasSlot, linkLabelFrom } = useTopBar({
    children,
    isExpanded,
  });

  return (
    <header className={styles.topBar} data-layout={layout}>
      <div className={styles.brand}>
        <Brand />
      </div>

      {hasSlot && <div className={styles.slot}>{children}</div>}

      {isLinksVisible && (
        <div className={styles.link}>
          <FavoritesLink labelFrom={linkLabelFrom} />
        </div>
      )}
    </header>
  );
};
