// Progress storage that never throws: uses the given Storage, else keeps values in memory.
export function createStore(storage) {
  const memory = new Map();
  const PREFIX = 'rental-study:';
  return {
    get(key, fallback) {
      if (memory.has(key)) return memory.get(key);
      try {
        const raw = storage && storage.getItem(PREFIX + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      memory.set(key, value);
      try {
        if (storage) storage.setItem(PREFIX + key, JSON.stringify(value));
      } catch {
        /* storage blocked: memory copy is enough for this visit */
      }
    },
  };
}

let defaultStorage;
try { defaultStorage = globalThis.localStorage; } catch { defaultStorage = undefined; }
export const store = createStore(defaultStorage);
