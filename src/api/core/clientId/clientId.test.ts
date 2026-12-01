import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getClientId, resetMemoryClientId } from './clientId';

const UUID = '11111111-1111-4111-8111-111111111111';

describe('getClientId', () => {
  beforeEach(() => {
    localStorage.clear();
    resetMemoryClientId();
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(UUID);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the stored id without generating a new one', () => {
    localStorage.setItem('clientId', 'stored-id');

    expect(getClientId()).toBe('stored-id');
    expect(crypto.randomUUID).not.toHaveBeenCalled();
  });

  it('generates the id once and stores it', () => {
    expect(getClientId()).toBe(UUID);
    expect(getClientId()).toBe(UUID);
    expect(localStorage.getItem('clientId')).toBe(UUID);
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
  });

  it('keeps one valid id in memory when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(getClientId()).toBe(UUID);
    expect(getClientId()).toBe(UUID);
    expect(crypto.randomUUID).toHaveBeenCalledTimes(1);
  });
});
