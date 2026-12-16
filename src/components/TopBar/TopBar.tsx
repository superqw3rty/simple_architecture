import type { FC, ReactNode } from 'react';

import { Account } from './Account';
import { Brand } from './Brand';
import { FavoritesLink } from './FavoritesLink';
import { useTopBar } from './logic/useTopBar';
import { SignInLink } from './SignInLink';

import styles from './TopBar.module.scss';

export interface TopBarProps {
  // The page's own part of the bar: the search field on the search page.
  children?: ReactNode;
  // The slot fills the screen under the bar: the start screen of the search.
  isExpanded?: boolean;
  isLinksVisible?: boolean;
}

export const TopBar: FC<TopBarProps> = ({ children, isExpanded, isLinksVisible = true }) => {
  const { layout, hasSlot, linkLabelFrom, hasAccount, hasSignIn, signInRef } = useTopBar({
    children,
    isExpanded,
    isLinksVisible,
  });

  return (
    <header className={styles.topBar} data-layout={layout} data-account={hasAccount}>
      <div className={styles.brand}>
        <Brand />
      </div>

      {hasSlot && <div className={styles.slot}>{children}</div>}

      {hasAccount && (
        <div className={styles.account}>
          <Account />
        </div>
      )}

      {isLinksVisible && (
        <div className={styles.link}>
          {hasSignIn && <SignInLink linkRef={signInRef} />}
          {hasAccount && <FavoritesLink labelFrom={linkLabelFrom} />}
        </div>
      )}
    </header>
  );
};
