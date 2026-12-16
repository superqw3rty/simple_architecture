import { useMemo } from 'react';

import type { PaginationProps } from '../Pagination';
import { getPageItems } from './utils/getPageItems';
import { type PageViewItem, toViewItem } from './utils/toViewItem';

interface PageStepButton {
  isDisabled: boolean;
  onClick: () => void;
}

interface UsePaginationResult {
  isHidden: boolean;
  hasCaption: boolean;
  items: PageViewItem[];
  previous: PageStepButton;
  next: PageStepButton;
}

export function usePagination({
  page,
  totalPages,
  caption,
  onChange,
}: PaginationProps): UsePaginationResult {
  const items = useMemo(
    () =>
      getPageItems(page, totalPages).map((item, index) => toViewItem(item, index, page, onChange)),
    [page, totalPages, onChange],
  );

  return {
    isHidden: totalPages <= 1,
    hasCaption: Boolean(caption),
    items,
    previous: { isDisabled: page <= 1, onClick: () => onChange(page - 1) },
    next: { isDisabled: page >= totalPages, onClick: () => onChange(page + 1) },
  };
}
