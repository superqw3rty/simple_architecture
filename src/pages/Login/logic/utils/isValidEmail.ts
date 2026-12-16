// The longest address SMTP can carry.
const MAX_EMAIL_LENGTH = 254;
// Something@domain.tld and no spaces: same rule as the server (normalizeEmail).
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  const email = value.trim();

  return email.length <= MAX_EMAIL_LENGTH && EMAIL.test(email);
}
