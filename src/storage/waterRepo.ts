import { WaterEntry } from '../types';
import { addItem, generateId, readCollection, removeItem } from './db';
import { STORAGE_KEYS } from './keys';

export async function getWaterEntriesForDate(date: string): Promise<WaterEntry[]> {
  const all = await readCollection<WaterEntry>(STORAGE_KEYS.waterEntries);
  return all.filter((e) => e.date === date);
}

export async function addWaterEntry(date: string, amountMl: number): Promise<WaterEntry> {
  const entry: WaterEntry = {
    id: generateId(),
    date,
    amountMl,
    createdAt: new Date().toISOString(),
  };
  await addItem(STORAGE_KEYS.waterEntries, entry);
  return entry;
}

export async function deleteWaterEntry(id: string): Promise<void> {
  await removeItem<WaterEntry>(STORAGE_KEYS.waterEntries, id);
}

export async function getWaterTotalForDate(date: string): Promise<number> {
  const entries = await getWaterEntriesForDate(date);
  return entries.reduce((sum, e) => sum + e.amountMl, 0);
}
