import { act, cleanup, waitFor } from '@testing-library/react';
import type { MouseEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderHookWithRouter } from '@/router/testing';

import { useBackLink } from './useBackLink';

afterEach(cleanup);

const click = (init: Partial<MouseEvent<HTMLAnchorElement>> = {}): MouseEvent<HTMLAnchorElement> =>
  ({ button: 0, preventDefault: vi.fn(), ...init }) as unknown as MouseEvent<HTMLAnchorElement>;

describe('useBackLink', () => {
  it('goes back to the search the user came from, with its genre and page', async () => {
    const { result, router } = await renderHookWithRouter(useBackLink, {
      url: '/?q=murder&genre=Crime&page=2',
    });
    await act(() => router.navigate({ to: '/favorites' }));

    const event = click();
    act(() => result.current.onClick(event));

    expect(event.preventDefault).toHaveBeenCalled();
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(router.state.location.search).toEqual({ q: 'murder', genre: 'Crime', page: 2 });
  });

  it('lets the link open the search when the page was opened directly', async () => {
    const { result } = await renderHookWithRouter(useBackLink, { url: '/favorites' });

    const event = click();
    result.current.onClick(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('leaves a Ctrl-click to the browser: it opens the link in a new tab', async () => {
    const { result, router } = await renderHookWithRouter(useBackLink, { url: '/?q=murder' });
    await act(() => router.navigate({ to: '/favorites' }));

    const event = click({ ctrlKey: true });
    result.current.onClick(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});
