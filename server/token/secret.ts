import { randomBytes } from 'node:crypto';

// Read once at start (auth.md, D-93). No secret → a random one: tests and the first run
// work, but every restart signs everyone out.
function createRandomSecret(): string {
  console.warn('JWT_SECRET is not set: using a random secret, sign-ins will not survive a restart');
  return randomBytes(48).toString('base64url');
}

export const JWT_SECRET = process.env.JWT_SECRET || createRandomSecret();
