import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { auth } from './routes/auth/index.ts';
import { favorites } from './routes/favorites/index.ts';
import { shows } from './routes/shows/index.ts';
import { handleError } from './routes/utils/handleError/index.ts';
import { type AppEnv, readUser } from './routes/middleware/user/index.ts';

export const app = new Hono<AppEnv>().basePath('/api');

app.use(
  '/*',
  cors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
    maxAge: 600,
  }),
);

// After CORS: a preflight carries no token and needs none.
app.use('/*', readUser);

app.onError(handleError);

app.get('/health', (c) => c.json({ ok: true }));

app.route('/auth', auth);
app.route('/shows', shows);
app.route('/favorites', favorites);
