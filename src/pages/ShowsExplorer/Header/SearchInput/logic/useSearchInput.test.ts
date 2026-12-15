import { act, cleanup } from '@testing-library/react';
import type { ChangeEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderHookWithRouter } from '@/router/testing';

import { SEARCH_DEBOUNCE_MS } from '../constants';
import { useSearchInput } from './useSearchInput';

type Rendered = Awaited<ReturnType<typeof renderHookWithRouter<ReturnType<typeof useSearchInput>>>>;

// The router renders with real timers; the debounce is then driven by fake ones.
async function renderField(url = '/'): Promise<Rendered> {
  const rendered = await renderHookWithRouter(useSearchInput, { url });
  vi.useFakeTimers();
  return rendered;
}

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const type = ({ result }: Rendered, value: string): void => {
  const event = { target: { value } } as ChangeEvent<HTMLInputElement>;
  act(() => result.current.onSearchInputChange(event));
};

// Lets the debounce run out, then the navigation it starts settle.
const pause = async (ms = SEARCH_DEBOUNCE_MS): Promise<void> => {
  await act(() => vi.advanceTimersByTimeAsync(ms));
};

const urlOf = ({ router }: Rendered): unknown => router.state.location.search;

describe('useSearchInput', () => {
  it('opens a shared link with its search in the field', async () => {
    const rendered = await renderField('/?q=murder&genre=Crime');

    expect(rendered.result.current.value).toBe('murder');
  });

  it('writes the term to the URL only once typing pauses', async () => {
    const rendered = await renderField();

    for (const value of ['k', 'ki', 'kil', ' kill ']) {
      type(rendered, value);
    }
    await pause(SEARCH_DEBOUNCE_MS - 1);
    expect(urlOf(rendered)).toEqual({});

    await pause(1);
    expect(urlOf(rendered)).toEqual({ q: 'kill' });
    expect(rendered.result.current.value).toBe(' kill ');
  });

  it('makes each search a history entry: Back returns the previous one', async () => {
    const rendered = await renderField('/?q=the&genre=Drama&page=2');
    const entries = rendered.router.history.length;

    type(rendered, 'the original');
    await pause();
    expect(urlOf(rendered)).toEqual({ q: 'the original' });
    expect(rendered.router.history.length).toBe(entries + 1);

    await act(async () => rendered.router.history.back());
    await pause();
    expect(urlOf(rendered)).toEqual({ q: 'the', genre: 'Drama', page: 2 });
    expect(rendered.result.current.value).toBe('the');
  });

  it('returns to the start screen without a pause when the field is cleared', async () => {
    const rendered = await renderField('/?q=murder');

    type(rendered, '  ');
    await pause(0);

    expect(urlOf(rendered)).toEqual({});
  });

  it('does not bring back the old term when typing again right after clearing', async () => {
    const rendered = await renderField('/?q=murder');
    type(rendered, '');
    await pause(0);

    type(rendered, 'k');
    await pause(SEARCH_DEBOUNCE_MS - 1);

    expect(urlOf(rendered)).toEqual({});
  });

  it('shows a term that came from outside the field, e.g. an example chip', async () => {
    const rendered = await renderField('/?q=murder');

    await act(() => rendered.router.navigate({ to: '/', search: { q: 'Batman' } }));
    await pause();

    expect(rendered.result.current.value).toBe('Batman');
    expect(urlOf(rendered)).toEqual({ q: 'Batman' });
  });

  it('keeps a key typed while its own term is on the way to the URL', async () => {
    const rendered = await renderField();
    type(rendered, 'the');
    // The debounce fires and starts the navigation, which has not landed yet.
    act(() => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });

    type(rendered, 'the o');
    await pause(0);

    expect(urlOf(rendered)).toEqual({ q: 'the' });
    expect(rendered.result.current.value).toBe('the o');
  });
});
