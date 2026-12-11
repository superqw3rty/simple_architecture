import { ValidationError } from '#server/error.ts';

// The longest address SMTP can carry.
const MAX_EMAIL_LENGTH = 254;
// Something@domain.tld and no spaces: only a real letter could prove more than that.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The email is the user id (D-90), so one address in any case is one user.
export function normalizeEmail(value: unknown): string {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';

  if (email.length > MAX_EMAIL_LENGTH || !EMAIL.test(email)) {
    throw new ValidationError('Invalid email');
  }

  return email;
}
