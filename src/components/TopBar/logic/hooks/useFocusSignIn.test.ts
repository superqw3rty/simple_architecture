import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { createElement, type FC, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';

import { useFocusSignIn } from './useFocusSignIn';

const { queryKey } = authQueries.session();
const user = { email: 'alice@mail.com' };
let queryClient: QueryClient;
let link: HTMLAnchorElement;

const wrapper: FC<{ children: ReactNode }> = ({ children }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

beforeEach(() => {
  queryClient = new QueryClient();
  link = document.body.appendChild(document.createElement('a'));
  link.href = '#/login';
});

afterEach(() => {
  cleanup();
  link.remove();
});

const render = (session: { user: typeof user | null }): (() => void) => {
  queryClient.setQueryData(queryKey, session);
  const { result } = renderHook(() => useFocusSignIn(), { wrapper });
  result.current.current = link;
  return () => act(() => void queryClient.setQueryData(queryKey, { user: null }));
};

describe('useFocusSignIn', () => {
  it('focuses the link when the user becomes a guest', async () => {
    const signOut = render({ user });

    signOut();

    await waitFor(() => expect(document.activeElement).toBe(link));
  });

  it('does not take the focus on a page opened by a guest', async () => {
    render({ user: null });

    await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves a focus that is elsewhere', async () => {
    const input = document.body.appendChild(document.createElement('input'));
    const signOut = render({ user });
    input.focus();

    signOut();

    await vi.waitFor(() => expect(queryClient.getQueryData(queryKey)).toEqual({ user: null }));
    expect(document.activeElement).toBe(input);
    input.remove();
  });
});
