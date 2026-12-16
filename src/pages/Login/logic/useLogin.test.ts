import { QueryClient } from '@tanstack/react-query';
import { act, cleanup, waitFor } from '@testing-library/react';
import type { ChangeEvent, SubmitEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authQueries } from '@/api';
import { login } from '@/logic/tasks/login';
import { renderHookWithRouter } from '@/router/testing';

import { useLogin } from './useLogin';

vi.mock('@/logic/tasks/login', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/logic/tasks/login')>()),
  login: vi.fn(),
}));

const user = { email: 'alice@mail.com' };
let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient();
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ user: null }))),
  );
});

// What the real task does on success.
const signIn = (): void => {
  queryClient.setQueryData(authQueries.session().queryKey, { user });
};

afterEach(() => {
  cleanup();
  vi.mocked(login).mockReset();
  vi.unstubAllGlobals();
});

const submit = { preventDefault: () => {} } as SubmitEvent<HTMLFormElement>;

const type = (value: string): ChangeEvent<HTMLInputElement> =>
  ({ target: { value } }) as ChangeEvent<HTMLInputElement>;

const renderWithEmail = async (
  email: string,
  url = '/login',
): ReturnType<typeof renderHookWithRouter<ReturnType<typeof useLogin>>> => {
  const view = await renderHookWithRouter(useLogin, { url, queryClient });
  act(() => view.result.current.onEmailChange(type(email)));
  return view;
};

describe('useLogin', () => {
  it('shows a broken email at the field without calling the task', async () => {
    const { result } = await renderWithEmail('alice');

    act(() => result.current.onSubmit(submit));

    expect(result.current.errorText).toBe('Enter a valid email address.');
    expect(result.current.isInvalid).toBe(true);
    expect(login).not.toHaveBeenCalled();
  });

  it('shows a failure without marking the field, and drops it on typing', async () => {
    vi.mocked(login).mockResolvedValue({ error: 'failed' });
    const { result } = await renderWithEmail('alice@mail.com');

    await act(async () => result.current.onSubmit(submit));

    expect(result.current.errorText).toBe('Couldn’t sign in. Please try again.');
    expect(result.current.isInvalid).toBe(false);

    act(() => result.current.onEmailChange(type('bob@mail.com')));
    expect(result.current.errorText).toBe('');
  });

  it.each([
    ['/login?redirect=%2Ffavorites', '/favorites'],
    ['/login', '/'],
  ])('after %s goes to %s', async (url, target) => {
    vi.mocked(login).mockImplementation(() => {
      signIn();
      return Promise.resolve({ error: null });
    });
    const { result, router } = await renderWithEmail('alice@mail.com', url);

    await act(async () => result.current.onSubmit(submit));

    await waitFor(() => expect(router.state.location.pathname).toBe(target));
  });

  it('sends a signed-in user away without calling the task', async () => {
    signIn();

    const { router } = await renderHookWithRouter(useLogin, {
      url: '/login?redirect=%2Ffavorites',
      queryClient,
    });

    await waitFor(() => expect(router.state.location.pathname).toBe('/favorites'));
    expect(login).not.toHaveBeenCalled();
  });
});
