import AsyncStorage from '@react-native-async-storage/async-storage';

// Generic typed helpers around AsyncStorage. Every collection is stored as a
// single JSON array under one key -- for a single-user, on-device app the
// data volumes involved (hundreds to low thousands of log entries) are tiny,
// so this keeps the code simple and avoids a native SQLite dependency while
// still giving us fast, synchronous-feeling reads once loaded into memory.

export async function readCollection<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (err) {
    console.warn(`[storage] failed to read ${key}`, err);
    return [];
  }
}

export async function writeCollection<T>(key: string, items: T[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.warn(`[storage] failed to write ${key}`, err);
    throw err;
  }
}

export async function addItem<T>(key: string, item: T): Promise<T[]> {
  const items = await readCollection<T>(key);
  const next = [...items, item];
  await writeCollection(key, next);
  return next;
}

export async function updateItem<T extends { id: string }>(
  key: string,
  id: string,
  patch: Partial<T>
): Promise<T[]> {
  const items = await readCollection<T>(key);
  const next = items.map((it) => (it.id === id ? { ...it, ...patch } : it));
  await writeCollection(key, next);
  return next;
}

export async function removeItem<T extends { id: string }>(
  key: string,
  id: string
): Promise<T[]> {
  const items = await readCollection<T>(key);
  const next = items.filter((it) => it.id !== id);
  await writeCollection(key, next);
  return next;
}

export async function readObject<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`[storage] failed to read object ${key}`, err);
    return null;
  }
}

export async function writeObject<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[storage] failed to write object ${key}`, err);
    throw err;
  }
}

export async function removeObject(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch (err) {
    console.warn(`[storage] failed to remove ${key}`, err);
  }
}

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
