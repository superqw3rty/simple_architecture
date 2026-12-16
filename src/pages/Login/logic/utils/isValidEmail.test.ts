import { describe, expect, it } from 'vitest';

import { isValidEmail } from './isValidEmail';

describe('isValidEmail', () => {
  it('accepts an address with a domain and a zone, ignoring outer spaces', () => {
    expect(isValidEmail('alice@mail.com')).toBe(true);
    expect(isValidEmail('  Alice@Mail.com ')).toBe(true);
  });

  it('rejects an empty value, a missing part or inner spaces', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('alice')).toBe(false);
    expect(isValidEmail('alice@mail')).toBe(false);
    expect(isValidEmail('@mail.com')).toBe(false);
    expect(isValidEmail('al ice@mail.com')).toBe(false);
  });

  it('rejects an address longer than 254 characters', () => {
    expect(isValidEmail(`${'a'.repeat(250)}@b.co`)).toBe(false);
  });
});
