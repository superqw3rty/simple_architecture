import { useNavigate, useSearch } from '@tanstack/react-router';
import { type ChangeEvent, useCallback, useEffect, useState } from 'react';

import { useDebouncedValue } from '@/logic/hooks/useDebouncedValue';

import { SEARCH_DEBOUNCE_MS } from '../constants';

interface UseSearchInputResult {
  value: string;
  onSearchInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

// The search is ?q= in the URL (D-57); the field keeps the text being typed until it settles.
export function useSearchInput(): UseSearchInputResult {
  const { q = '' } = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });
  const [query, setQuery] = useState(q);
  const [shownQ, setShownQ] = useState(q);
  const trimmed = query.trim();
  // An empty field needs no pause: clearing goes back to the start screen at once.
  const debounced = useDebouncedValue(trimmed, trimmed ? SEARCH_DEBOUNCE_MS : 0);

  // ?q= changed: Back, an example chip, or our own write below. Only a change that is not
  // ours goes into the field; ours equals `debounced`, and the user may already be typing
  // past it. Adjusted while rendering, not in an effect, so the field never shows old text.
  if (q !== shownQ) {
    setShownQ(q);
    if (q !== debounced) {
      setQuery(q);
    }
  }

  // Writes the term once typing settles (debounced has caught up with the field), dropping
  // genre and page. Every settled search is a history entry: Back returns to the one before.
  useEffect(() => {
    if (debounced !== trimmed || debounced === q) {
      return;
    }

    void navigate({ search: debounced ? { q: debounced } : {} });
  }, [debounced, trimmed, q, navigate]);

  const onSearchInputChange = useCallback((event: ChangeEvent<HTMLInputElement>): void => {
    setQuery(event.target.value);
  }, []);

  return { value: query, onSearchInputChange };
}
