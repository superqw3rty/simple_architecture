import { useLocation } from '@tanstack/react-router';
import { act, cleanup, screen, waitFor } from '@testing-library/react';
import { createElement, type FC } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderWithRouter } from '@/router/testing';

import { usePageHeading } from './usePageHeading';

afterEach(cleanup);

const Heading: FC = () => {
  const ref = usePageHeading();
  return createElement('h1', { ref, tabIndex: -1 }, 'Page title');
};

// The test router renders one component on every route; keyed by path it mounts again on a
// move to another route, as different pages of the app do.
const Page: FC = () => {
  const pathname = useLocation({ select: (location) => location.pathname });
  return createElement(Heading, { key: pathname });
};

describe('usePageHeading', () => {
  it('leaves focus alone on the first load', async () => {
    await renderWithRouter(Page, { url: '/', isFirstLoad: true });

    await screen.findByRole('heading');
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses the heading of a page opened by a navigation', async () => {
    const { router } = await renderWithRouter(Page, { url: '/', isFirstLoad: true });
    await screen.findByRole('heading');

    await act(() => router.navigate({ to: '/favorites' }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading')));
  });
});
