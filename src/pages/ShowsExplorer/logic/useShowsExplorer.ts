import { useSearch } from '@tanstack/react-router';
import { type RefObject, useRef } from 'react';

import { usePageHeading } from '@/logic/hooks/usePageHeading';

interface UseShowsExplorerResult {
  isCompact: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  // Shared by the field and the example chips: a chip keeps focus in the field (useExampleChips).
  inputRef: RefObject<HTMLInputElement | null>;
}

// The page collapses its header once there is a search in the URL (?q=).
export function useShowsExplorer(): UseShowsExplorerResult {
  const { q } = useSearch({ from: '/' });
  const headingRef = usePageHeading();
  const inputRef = useRef<HTMLInputElement>(null);

  return { isCompact: Boolean(q), headingRef, inputRef };
}
