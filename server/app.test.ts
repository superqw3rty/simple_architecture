import { describe, expect, it } from 'vitest';
import { app } from './app.ts';

describe('app', () => {
  it('answers the health check under /api', async () => {
    const response = await app.request('/api/health');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  // Without the header the browser hides the 401 from the front, and it never refreshes.
  it('keeps the CORS headers on a 401', async () => {
    const response = await app.request('/api/favorites', {
      headers: { Origin: 'http://localhost:5173', Authorization: 'Bearer garbage' },
    });

    expect(response.status).toBe(401);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
  });

  // In production the front is on another origin: without this the browser blocks the token.
  it('lets the front send Authorization and POST across origins', async () => {
    const response = await app.request('/api/favorites', {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization',
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain('POST');
  });
});
