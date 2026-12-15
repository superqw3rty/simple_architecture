import type { FC, RefObject } from 'react';

import { TopBar } from '@/components/TopBar';

import { ExampleChips } from './ExampleChips';
import { Hero } from './Hero';
import { SearchInput } from './SearchInput';

import styles from './Header.module.scss';

interface HeaderProps {
  isCompact: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
}

// The search lives in the top bar's slot: on the start screen it fills the screen,
// with results it sits in the bar. The field stays one DOM node in both.
export const Header: FC<HeaderProps> = ({ isCompact, inputRef }) => {
  return (
    <TopBar isExpanded={!isCompact}>
      <div className={`container ${isCompact ? styles.compactHero : styles.fullHeightHero}`}>
        {!isCompact && <Hero />}

        <SearchInput inputRef={inputRef} />

        {!isCompact && <ExampleChips inputRef={inputRef} />}
      </div>
    </TopBar>
  );
};
