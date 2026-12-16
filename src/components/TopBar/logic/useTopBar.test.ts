import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook as render, type RenderHookResult } from '@testing-library/react';
import { createElement, type FC, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { authQueries } from '@/api';

import { useTopBar } from './useTopBar';

const slot = createElement('input');

const renderHook = <T>(
  hook: () => T,
  user: { email: string } | null = null,
): RenderHookResult<T, unknown> => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(authQueries.session().queryKey, { user });
  const wrapper: FC<{ children: ReactNode }> = ({ children }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return render(hook, { wrapper });
};

describe('useTopBar', () => {
  it('shows only the brand and the link without a slot', () => {
    const { result } = renderHook(() => useTopBar({}));

    expect(result.current).toMatchObject({
      layout: 'plain',
      hasSlot: false,
      linkLabelFrom: 'tablet',
    });
  });

  it('lets the slot fill the screen on the start screen', () => {
    const { result } = renderHook(() => useTopBar({ children: slot, isExpanded: true }));

    expect(result.current).toMatchObject({
      layout: 'expanded',
      hasSlot: true,
      linkLabelFrom: 'tablet',
    });
  });

  it('puts the slot in the bar and shortens the link to its star below desktop', () => {
    const { result } = renderHook(() => useTopBar({ children: slot }));

    expect(result.current).toMatchObject({
      layout: 'inline',
      hasSlot: true,
      linkLabelFrom: 'desktop',
    });
  });

  it('offers a guest to sign in, and a user their account', () => {
    const guest = renderHook(() => useTopBar({}));
    const user = renderHook(() => useTopBar({}), { email: 'alice@mail.com' });

    expect(guest.result.current).toMatchObject({ hasSignIn: true, hasAccount: false });
    expect(user.result.current).toMatchObject({ hasSignIn: false, hasAccount: true });
  });

  it('has neither in a bar without links', () => {
    const { result } = renderHook(() => useTopBar({ isLinksVisible: false }));

    expect(result.current).toMatchObject({ hasSignIn: false, hasAccount: false });
  });
});
