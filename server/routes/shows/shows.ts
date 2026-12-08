import { searchShows } from '#server/tasks/searchShows/index.ts';
import type { ApiErrorBody, ShowsPage } from '#shared';
import { Hono } from 'hono';
import type { AppEnv } from '../utils/clientId/index.ts';

export const shows = new Hono<AppEnv>();

// GET /api/shows?q=&genre=&page= — errors of the task go to handleError, no try/catch here.
shows.get('/', async (c) => {
  const term = c.req.query('q')?.trim();

  if (!term) {
    return c.json<ApiErrorBody>({ error: 'Query "q" is required' }, 400);
  }

  const genre = c.req.query('genre')?.trim() || null;
  const page = Number.parseInt(c.req.query('page') ?? '', 10) || 1;

  const clientId = c.get('clientId');
  return c.json<ShowsPage>(await searchShows({ term, genre, page, userId: clientId }));
});
