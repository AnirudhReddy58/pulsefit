import { WeightLog } from '../types';
import { addItem, generateId, readCollection, removeItem } from './db';
import { STORAGE_KEYS } from './keys';

export async function getWeightLogs(): Promise<WeightLog[]> {
  const all = await readCollection<WeightLog>(STORAGE_KEYS.weightLogs);
  return all.sort((a, b) => a.date.localeCompare(b.date));
}

export async function addWeightLog(date: string, weightKg: number): Promise<WeightLog> {
  const entry: WeightLog = { id: generateId(), date, weightKg, createdAt: new Date().toISOString() };
  await addItem(STORAGE_KEYS.weightLogs, entry);
  return entry;
}

export async function deleteWeightLog(id: string): Promise<void> {
  await removeItem<WeightLog>(STORAGE_KEYS.weightLogs, id);
}

export async function getLatestWeight(): Promise<number | null> {
  const logs = await getWeightLogs();
  if (logs.length === 0) return null;
  return logs[logs.length - 1].weightKg;
}
