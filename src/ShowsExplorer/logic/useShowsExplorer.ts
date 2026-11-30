import { useRef, type RefObject } from 'react';
import { useSearch } from '@tanstack/react-router';

interface UseShowsExplorerResult {
  isCompact: boolean;
  // Shared by the field and the example chips: a chip keeps focus in the field (useExampleChips).
  inputRef: RefObject<HTMLInputElement | null>;
}

// The page collapses its header once there is a search in the URL (?q=).
export function useShowsExplorer(): UseShowsExplorerResult {
  const { q } = useSearch({ from: '/' });
  const inputRef = useRef<HTMLInputElement>(null);

  return { isCompact: Boolean(q), inputRef };
}
