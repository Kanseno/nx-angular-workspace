import { readCardToken, saveCardToken } from './card-token-storage';
import { memoryStorage, throwingStorage } from './memory-storage.testing';

describe('card token storage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps one token per merchant', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    saveCardToken('fournil', 'token-fournil');
    saveCardToken('lumiere', 'token-lumiere');

    expect(readCardToken('fournil')).toBe('token-fournil');
    expect(readCardToken('lumiere')).toBe('token-lumiere');
    expect(readCardToken('pizzapero')).toBeNull();
  });

  it('survives a storage that throws', () => {
    vi.stubGlobal('localStorage', throwingStorage());

    expect(readCardToken('fournil')).toBeNull();
    expect(() => saveCardToken('fournil', 'token')).not.toThrow();
  });
});
