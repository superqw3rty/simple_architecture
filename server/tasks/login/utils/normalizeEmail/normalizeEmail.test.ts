import { describe, expect, it } from 'vitest';
import { ValidationError } from '#server/error.ts';
import { normalizeEmail } from './normalizeEmail.ts';

// `@mail.com` is 9 characters long.
const ofLength = (length: number): string => `${'a'.repeat(length - 9)}@mail.com`;

describe('normalizeEmail', () => {
  it('trims and lower-cases', () => {
    expect(normalizeEmail('  Alice@Mail.COM ')).toBe('alice@mail.com');
  });

  it('takes the longest allowed address', () => {
    expect(normalizeEmail(ofLength(254))).toHaveLength(254);
  });

  it.each([
    '',
    '   ',
    'alice',
    'alice@',
    '@mail.com',
    'alice@mail',
    'a b@mail.com',
    'a@b@mail.com',
    ofLength(255),
    42,
    null,
    undefined,
  ])('rejects %o', (value) => {
    expect(() => normalizeEmail(value)).toThrow(ValidationError);
  });
});
