import { parseTtl } from './utils/parseTtl/index.ts';

const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

// From .env: set 20 to watch the refresh locally (auth.md). Bad or empty → 15 minutes.
export const ACCESS_TOKEN_TTL_SECONDS = parseTtl(
  process.env.ACCESS_TOKEN_TTL_SECONDS,
  DEFAULT_ACCESS_TOKEN_TTL_SECONDS,
);
export const REFRESH_TOKEN_TTL_SECONDS = 5 * 24 * 60 * 60;
