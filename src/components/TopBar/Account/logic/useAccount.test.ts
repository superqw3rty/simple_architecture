import { QueryClient } from '@tanstack/react-query';
import { act, cleanup, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';
import { logout } from '@/logic/tasks/logout';
import { renderHookWithRouter } from '@/router/testing';
import { getSnapshot } from '@/stores/toasts';
import { resetToasts } from '@/stores/toasts/toasts';

import { useAccount } from './useAccount';

vi.mock('@/logic/tasks/logout');

beforeEach(() => {
  vi.resetAllMocks();
  resetToasts();
});

afterEach(cleanup);

const render = (
  url = '/',
): ReturnType<typeof renderHookWithRouter<ReturnType<typeof useAccount>>> => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(authQueries.session().queryKey, { user: { email: 'alice@mail.com' } });
  return renderHookWithRouter(useAccount, { url, queryClient });
};

describe('useAccount', () => {
  it('shows the email of the user', async () => {
    const { result } = await render();

    expect(result.current.email).toBe('alice@mail.com');
  });

  it('logs out, then says so', async () => {
    const { result } = await render();

    await act(async () => result.current.onLogout());

    expect(logout).toHaveBeenCalledOnce();
    expect(getSnapshot()).toMatchObject([{ kind: 'removed', text: 'You’re signed out.' }]);
  });

  it('ignores a second press while it waits', async () => {
    vi.mocked(logout).mockReturnValue(new Promise(() => {}));
    const { result } = await render();

    act(() => result.current.onLogout());
    act(() => result.current.onLogout());

    expect(result.current.isPending).toBe(true);
    expect(logout).toHaveBeenCalledOnce();
  });

  it('leaves the favorites page before logging out', async () => {
    const { result, router } = await render('/favorites');
    let pathAtLogout = '';
    vi.mocked(logout).mockImplementation(() => {
      pathAtLogout = router.state.location.pathname;
      return Promise.resolve();
    });

    act(() => result.current.onLogout());

    await waitFor(() => expect(logout).toHaveBeenCalled());
    expect(pathAtLogout).toBe('/');
  });
});
