import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { clearAuthTokens, getAuthTokens, setAuthTokens } from '../authTokens';
import { request } from './http';

import type { TokenPair } from '#shared';

vi.mock('../config', () => ({ API_URL: '' }));

type Init = { headers: Record<string, string> };
type FetchMock = Mock<(url: string, init: Init) => Promise<Response>>;

const stubFetch = (impl: (url: string, init: Init) => Promise<Response>): FetchMock => {
  const mock = vi.fn(impl);
  vi.stubGlobal('fetch', mock);
  return mock;
};

/** Answers the calls one by one, in this order. */
const stubAnswers = (...answers: Response[]): FetchMock =>
  stubFetch(() => Promise.resolve(answers.shift() ?? status(599)));

const status = (code: number): Response => new Response(null, { status: code });
const okJson = (): Promise<Response> => Promise.resolve(Response.json({}));

/** Each call as [url, Authorization header]. */
const sent = (mock: FetchMock): [string, string | undefined][] =>
  mock.mock.calls.map(([url, init]) => [url, init.headers.Authorization]);

const PAIR: TokenPair = { accessToken: 'access-1', refreshToken: 'refresh-1' };
const NEXT: TokenPair = { accessToken: 'access-2', refreshToken: 'refresh-2' };

beforeEach(() => {
  localStorage.clear();
  clearAuthTokens();
});

describe('request: access token', () => {
  it('sends it to our API', async () => {
    setAuthTokens(PAIR);
    const mock = stubFetch(okJson);

    await request('/api/favorites');

    expect(sent(mock)).toEqual([['/api/favorites', 'Bearer access-1']]);
  });

  it('sends no Authorization header without tokens', async () => {
    const mock = stubFetch(okJson);

    await request('/api/favorites');

    expect(mock.mock.calls[0]?.[1].headers).not.toHaveProperty('Authorization');
  });

  it('never gives it to another site, even when that site answers 401', async () => {
    setAuthTokens(PAIR);
    const mock = stubAnswers(status(401));

    await expect(request('https://x.test/items')).rejects.toMatchObject({ status: 401 });

    expect(sent(mock)).toEqual([['https://x.test/items', undefined]]);
  });
});

describe('request: 401', () => {
  beforeEach(() => {
    setAuthTokens(PAIR);
  });

  it.each(['/api/favorites', '/api/auth/session'])(
    'refreshes the tokens and sends %s again',
    async (url) => {
      const mock = stubAnswers(status(401), Response.json(NEXT), Response.json({ ok: 1 }));

      await expect(request(url)).resolves.toEqual({ ok: 1 });

      expect(sent(mock).map(([calledUrl]) => calledUrl)).toEqual([url, '/api/auth/refresh', url]);
      expect(sent(mock)[2]?.[1]).toBe('Bearer access-2');
    },
  );

  it('refreshes once for parallel requests', async () => {
    const mock = stubFetch((url, init) => {
      if (url === '/api/auth/refresh') {
        return Promise.resolve(Response.json(NEXT));
      }
      const isNew = init.headers.Authorization === 'Bearer access-2';
      return Promise.resolve(isNew ? Response.json({}) : status(401));
    });

    await Promise.all([request('/api/favorites'), request('/api/shows')]);

    const refreshes = sent(mock).filter(([url]) => url === '/api/auth/refresh');
    expect(refreshes).toHaveLength(1);
  });

  it('retries without a refresh when another access token is already stored', async () => {
    const answers = [status(401), Response.json({})];
    const mock = stubFetch(() => {
      // Another tab refreshed while this request was in flight.
      setAuthTokens(NEXT);
      return Promise.resolve(answers.shift() ?? status(599));
    });

    await request('/api/favorites');

    expect(sent(mock)).toEqual([
      ['/api/favorites', 'Bearer access-1'],
      ['/api/favorites', 'Bearer access-2'],
    ]);
  });

  it('retries as a guest when the refresh token is rejected', async () => {
    const mock = stubAnswers(status(401), status(401), Response.json({}));

    await request('/api/shows');

    expect(getAuthTokens()).toBeNull();
    expect(sent(mock)[2]).toEqual(['/api/shows', undefined]);
  });

  it('gives up and keeps the tokens when the refresh fails', async () => {
    const mock = stubAnswers(status(401), status(500));

    await expect(request('/api/favorites')).rejects.toMatchObject({ status: 401 });

    expect(mock).toHaveBeenCalledTimes(2);
    expect(getAuthTokens()).toEqual(PAIR);
  });

  it('retries only once', async () => {
    const mock = stubAnswers(status(401), Response.json(NEXT), status(401));

    await expect(request('/api/favorites')).rejects.toMatchObject({ status: 401 });

    expect(mock).toHaveBeenCalledTimes(3);
  });

  it('does nothing for a guest', async () => {
    clearAuthTokens();
    const mock = stubAnswers(status(401));

    await expect(request('/api/favorites')).rejects.toMatchObject({ status: 401 });

    expect(mock).toHaveBeenCalledTimes(1);
  });

  it.each(['/api/auth/login', '/api/auth/refresh', '/api/auth/logout'])(
    'does not refresh after a 401 from %s',
    async (url) => {
      const mock = stubAnswers(status(401));

      await expect(request(url, { method: 'POST' })).rejects.toMatchObject({ status: 401 });

      expect(mock).toHaveBeenCalledTimes(1);
    },
  );

  it.each([403, 500])('does not refresh after a %i', async (code) => {
    const mock = stubAnswers(status(code));

    await expect(request('/api/favorites')).rejects.toMatchObject({ status: code });

    expect(mock).toHaveBeenCalledTimes(1);
  });
});
