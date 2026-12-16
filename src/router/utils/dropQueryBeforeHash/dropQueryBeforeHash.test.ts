import { afterEach, describe, expect, it } from 'vitest';

import { dropQueryBeforeHash } from './dropQueryBeforeHash';

const open = (url: string, state: unknown = null): void => {
  window.history.replaceState(state, '', url);
};

const address = (): string =>
  `${window.location.pathname}${window.location.search}${window.location.hash}`;

afterEach(() => open('/'));

describe('dropQueryBeforeHash', () => {
  it('removes the query before "#" and keeps the route after it', () => {
    open('/tv_shows/?utm_source=chat#/?q=murder&page=2');

    dropQueryBeforeHash();

    expect(address()).toBe('/tv_shows/#/?q=murder&page=2');
  });

  it('keeps the history state of the entry', () => {
    open('/?fbclid=1#/favorites', { __TSR_index: 3 });

    dropQueryBeforeHash();

    expect(window.history.state).toEqual({ __TSR_index: 3 });
    expect(address()).toBe('/#/favorites');
  });

  it('leaves an address without a query as it is', () => {
    open('/tv_shows/pr-preview/pr-12/#/?q=batman');

    dropQueryBeforeHash();

    expect(address()).toBe('/tv_shows/pr-preview/pr-12/#/?q=batman');
  });
});
