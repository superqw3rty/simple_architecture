import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { describe, expect, it, vi } from 'vitest';
import {
  LimitError,
  NotFoundError,
  UnauthorizedError,
  UpstreamError,
  ValidationError,
} from '#server/error.ts';
import { handleError } from './handleError.ts';

// A tiny app whose only route throws the given error.
function requestThrowing(error: Error): Promise<Response> {
  const testApp = new Hono();
  testApp.onError(handleError);
  testApp.get('/', () => {
    throw error;
  });
  return Promise.resolve(testApp.request('/'));
}

describe('handleError', () => {
  it.each([
    [400, new ValidationError('Invalid email')],
    [401, new UnauthorizedError('Sign in required')],
  ])('answers %i to $name', async (status, error) => {
    const response = await requestThrowing(error);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: error.message });
  });

  it('turns NotFoundError into 404', async () => {
    const response = await requestThrowing(new NotFoundError('TVmaze: /shows/1 not found'));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'TVmaze: /shows/1 not found' });
  });

  it('turns UpstreamError into 502 and logs it with the cause', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new UpstreamError('TVmaze is unreachable', { cause: new Error('timeout') });

    const response = await requestThrowing(error);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'TVmaze is unreachable' });
    expect(log).toHaveBeenCalledWith(error);
  });

  it('turns LimitError into 409', async () => {
    const response = await requestThrowing(new LimitError('Too many favorites'));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'Too many favorites' });
  });

  it('keeps the status of an HTTPException', async () => {
    const response = await requestThrowing(new HTTPException(400, { message: 'Empty term' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Empty term' });
  });

  it('hides an unknown error behind 500 and logs it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new TypeError('secret details');

    const response = await requestThrowing(error);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Internal server error' });
    expect(log).toHaveBeenCalledWith(error);
    log.mockRestore();
  });
});
