// In-memory stand-in for @react-native-async-storage/async-storage.
// Behaves like the real thing for the surface the app uses: string-only
// values, null for a missing key, and async everywhere.

const store = new Map<string, string>();

const AsyncStorage = {
  async getItem(key: string): Promise<string | null> {
    return store.has(key) ? (store.get(key) as string) : null;
  },
  async setItem(key: string, value: string): Promise<void> {
    store.set(key, value);
  },
  async removeItem(key: string): Promise<void> {
    store.delete(key);
  },
  async clear(): Promise<void> {
    store.clear();
  },
  async getAllKeys(): Promise<string[]> {
    return [...store.keys()];
  },
  // Test-only helpers.
  __reset(): void {
    store.clear();
  },
  __raw(): Map<string, string> {
    return store;
  },
};

export default AsyncStorage;
