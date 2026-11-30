import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { handleError } from '../handleError/index.ts';
import { type AppEnv, CLIENT_ID_HEADER, readClientId, requireClientId } from './clientId.ts';

const ID = '0b6a7c1e-3f2d-4a5b-9c8d-1e2f3a4b5c6d';

// A tiny app: /read echoes what the middleware put into the context, /require insists on it.
const testApp = new Hono<AppEnv>();
testApp.use('*', readClientId);
testApp.onError(handleError);
testApp.get('/read', (c) => c.json({ clientId: c.get('clientId') }));
testApp.get('/require', (c) => c.json({ clientId: requireClientId(c) }));

const send = async (path: string, header?: string): Promise<Response> =>
  testApp.request(path, { headers: header === undefined ? {} : { [CLIENT_ID_HEADER]: header } });

describe('readClientId', () => {
  it('puts a valid UUID into the context', async () => {
    expect(await (await send('/read', ID)).json()).toEqual({ clientId: ID });
  });

  it('lower-cases and trims it, so one browser is one key', async () => {
    const response = await send('/read', `  ${ID.toUpperCase()} `);

    expect(await response.json()).toEqual({ clientId: ID });
  });

  it.each([undefined, '', 'alice', `${ID}x`, ID.replaceAll('-', '')])(
    'gives null for a missing or malformed id: %j',
    async (header) => {
      expect(await (await send('/read', header)).json()).toEqual({ clientId: null });
    },
  );
});

describe('requireClientId', () => {
  it('returns the id when there is one', async () => {
    expect(await (await send('/require', ID)).json()).toEqual({ clientId: ID });
  });

  it('answers 400 without one', async () => {
    const response = await send('/require', 'alice');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Header X-Client-Id with a UUID is required',
    });
  });
});
