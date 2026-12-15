import { act, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderHookWithRouter } from '@/router/testing';

import { useShowsExplorer } from './useShowsExplorer';

afterEach(cleanup);

describe('useShowsExplorer', () => {
  it('shows the full start screen without a search', async () => {
    const { result } = await renderHookWithRouter(useShowsExplorer);

    expect(result.current.isCompact).toBe(false);
  });

  it('collapses the header while there is a search in the URL', async () => {
    const { result, router } = await renderHookWithRouter(useShowsExplorer, {
      url: '/?q=murder',
    });
    expect(result.current.isCompact).toBe(true);

    await act(() => router.navigate({ to: '/', search: {} }));

    expect(result.current.isCompact).toBe(false);
  });
});
