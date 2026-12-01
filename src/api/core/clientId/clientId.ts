const STORAGE_KEY = 'clientId';

// Used when localStorage is unavailable (private mode, blocked storage): the id then lives
// until the page reloads, but stays a valid UUID, so the server still accepts it.
let memoryId: string | null = null;

/**
 * The id of this browser (D-59): a UUID made once and kept in localStorage.
 * The server keys favorites by it, so it must not change between visits.
 */
export function getClientId(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored) {
      return stored;
    }

    const created = memoryId ?? crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, created);

    return created;
  } catch {
    memoryId ??= crypto.randomUUID();
    return memoryId;
  }
}

/** For tests: forget the in-memory id. */
export function resetMemoryClientId(): void {
  memoryId = null;
}
