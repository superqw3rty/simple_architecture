import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { favorites } from './routes/favorites/index.ts';
import { shows } from './routes/shows/index.ts';
import { type AppEnv, CLIENT_ID_HEADER, readClientId } from './routes/utils/clientId/index.ts';
import { handleError } from './routes/utils/handleError/index.ts';

export const app = new Hono<AppEnv>().basePath('/api');

app.use(
  '/*',
  cors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    allowHeaders: ['Content-Type', CLIENT_ID_HEADER],
    allowMethods: ['GET', 'PUT', 'DELETE'],
    maxAge: 600,
  }),
);

// After CORS: a preflight carries no X-Client-Id and needs none.
app.use('/*', readClientId);

app.onError(handleError);

app.get('/health', (c) => c.json({ ok: true }));

app.route('/shows', shows);
app.route('/favorites', favorites);
