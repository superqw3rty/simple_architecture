import type { TokenPair } from '#shared';

const STORAGE_KEY = 'authTokens';

let memoryTokens: TokenPair | null = null;

function isTokenPair(value: unknown): value is TokenPair {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const { accessToken, refreshToken } = value as Partial<Record<keyof TokenPair, unknown>>;

  return (
    typeof accessToken === 'string' &&
    accessToken !== '' &&
    typeof refreshToken === 'string' &&
    refreshToken !== ''
  );
}

export function getAuthTokens(): TokenPair | null {
  let raw: string | null;

  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // The storage is unavailable, so use the in-memory copy.
    return memoryTokens;
  }

  try {
    const parsed: unknown = JSON.parse(raw ?? 'null');

    return isTokenPair(parsed)
      ? { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken }
      : null;
  } catch {
    // The storage is readable but holds garbage, so there are no tokens.
    return null;
  }
}

export function setAuthTokens(tokens: TokenPair): void {
  memoryTokens = { ...tokens };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    // The storage is unavailable, the in-memory copy is enough.
  }
}

export function clearAuthTokens(): void {
  memoryTokens = null;

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The storage is unavailable, nothing else to clear.
  }
}
