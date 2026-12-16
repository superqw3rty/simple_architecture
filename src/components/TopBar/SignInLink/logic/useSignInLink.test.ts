import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderHookWithRouter } from '@/router/testing';

import { useSignInLink } from './useSignInLink';

afterEach(cleanup);

describe('useSignInLink', () => {
  it('sends the current address as the way back', async () => {
    const url = '/?q=murder&page=2';

    const { result } = await renderHookWithRouter(useSignInLink, { url });

    expect(result.current.search).toEqual({ redirect: url });
  });
});
