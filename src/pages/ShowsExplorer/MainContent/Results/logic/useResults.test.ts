import { act, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatResultsTitle } from '@/pages/ShowsExplorer/MainContent/logic/utils/formatResultsTitle';
import { renderHookWithRouter } from '@/router/testing';
import type { ShowListItem, ShowsPage } from '@/types/show';

import { useResults } from './useResults';
import { formatPageRange } from './utils/formatPageRange';

const show = (id: number): ShowListItem => ({
  id,
  name: `Show ${id}`,
  genres: ['Drama'],
  imageUrl: null,
  rating: null,
  year: null,
  language: null,
  status: null,
  summary: '',
  isFavorite: false,
});

// Page 2 of the Drama filter: 5 dramas of 7 shows, 3 per page.
const RESULTS: ShowsPage = {
  items: [show(6), show(7)],
  page: 2,
  totalPages: 2,
  total: 5,
  pageSize: 3,
  genres: [
    { name: 'Drama', count: 5 },
    { name: 'Comedy', count: 2 },
  ],
  totalAll: 7,
};

type Rendered = Awaited<ReturnType<typeof renderHookWithRouter<ReturnType<typeof useResults>>>>;

// Term and genre come from the URL, the page — from the parent.
const renderResults = (results: ShowsPage = RESULTS): Promise<Rendered> =>
  renderHookWithRouter(() => useResults({ results }), { url: '/?q=murder&genre=Drama&page=2' });

afterEach(cleanup);

describe('useResults', () => {
  it('words the page the server sent', async () => {
    const { result } = await renderResults();

    expect(result.current).toMatchObject({
      title: '5 shows for “murder”',
      page: 2,
      totalPages: 2,
      pageCaption: 'Showing 4–5 of 5',
    });
    expect(result.current.visibleShows.map((item) => item.id)).toEqual([6, 7]);
  });

  it('builds chips from the server genres, "All" counts the whole search', async () => {
    const { result, router } = await renderResults();

    expect(result.current.hasGenres).toBe(true);
    expect(
      result.current.chips.map(({ label, count, isActive }) => [label, count, isActive]),
    ).toEqual([
      ['All', 7, false],
      ['Drama', 5, true],
      ['Comedy', 2, false],
    ]);

    await act(async () =>
      result.current.chips.find((chip) => chip.label === 'Comedy')?.onClick?.(),
    );
    expect(router.state.location.search).toEqual({ q: 'murder', genre: 'Comedy' });
  });

  it('has no chips when the search has no genres', async () => {
    const { result } = await renderResults({ ...RESULTS, genres: [] });

    expect(result.current).toMatchObject({ hasGenres: false, chips: [] });
  });

  it('asks for the page, moves focus to the heading and keeps the handler stable', async () => {
    const { result, router } = await renderResults();
    const focus = vi.fn();
    result.current.headingRef.current = { focus } as unknown as HTMLHeadingElement;
    const handler = result.current.onPageChange;

    await act(async () => handler(1));

    expect(router.state.location.search).toEqual({ q: 'murder', genre: 'Drama' });
    expect(focus).toHaveBeenCalledOnce();
    expect(result.current.onPageChange).toBe(handler);
  });
});

describe('formatResultsTitle', () => {
  it('uses the singular for one show', () => {
    expect(formatResultsTitle(1, 'kill')).toBe('1 show for “kill”');
  });
});

describe('formatPageRange', () => {
  it('names the items of the current page', () => {
    expect(formatPageRange(1, 3, 10)).toBe('Showing 1–3 of 10');
    expect(formatPageRange(4, 3, 10)).toBe('Showing 10–10 of 10');
  });
});
