import type { FC, RefObject } from 'react';
import styles from './Header.module.scss';
import { Logo } from './Logo';
import { Hero } from './Hero';
import { SearchInput } from './SearchInput';
import { ExampleChips } from './ExampleChips';

interface HeaderProps {
  isCompact: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
}

export const Header: FC<HeaderProps> = ({ isCompact, inputRef }) => {
  return (
    <header
      className={`${styles.header} ${isCompact ? styles.compactHeader : styles.fullHeightHeader}`}
    >
      <Logo />

      <div className={`container ${isCompact ? styles.compactHero : styles.fullHeightHero}`}>
        {!isCompact && <Hero />}

        <SearchInput inputRef={inputRef} />

        {!isCompact && <ExampleChips inputRef={inputRef} />}
      </div>
    </header>
  );
};
