import type { FC, RefObject } from 'react';

import { SearchIcon } from '@/components/ui/SearchIcon';
import { TextInput } from '@/components/ui/TextInput';

import { useSearchInput } from './logic/useSearchInput';

import styles from './SearchInput.module.scss';

interface SearchInputProps {
  inputRef: RefObject<HTMLInputElement | null>;
}

export const SearchInput: FC<SearchInputProps> = ({ inputRef }) => {
  const { value, onSearchInputChange } = useSearchInput();

  return (
    <div className={styles.searchInput}>
      <TextInput
        label="Search for a TV show"
        placeholder="Search for a TV show…"
        type="search"
        icon={<SearchIcon />}
        value={value}
        onChange={onSearchInputChange}
        inputRef={inputRef}
      />
    </div>
  );
};
