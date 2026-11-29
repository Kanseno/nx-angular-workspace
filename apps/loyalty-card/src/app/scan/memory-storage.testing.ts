/** In-memory `Storage` stub, installed with `vi.stubGlobal('localStorage', …)` in specs. */
export function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

/** A storage that throws on every access, like blocked site data. */
export function throwingStorage(): Storage {
  const deny = (): never => {
    throw new DOMException('denied', 'SecurityError');
  };
  return {
    length: 0,
    clear: deny,
    getItem: deny,
    key: deny,
    removeItem: deny,
    setItem: deny,
  };
}
