import { FoodEntry, FoodTemplate } from '../types';
import { addItem, generateId, readCollection, removeItem, writeCollection } from './db';
import { STORAGE_KEYS } from './keys';

export async function getFoodEntriesForDate(date: string): Promise<FoodEntry[]> {
  const all = await readCollection<FoodEntry>(STORAGE_KEYS.foodEntries);
  return all.filter((e) => e.date === date).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getFoodEntriesInRange(startDate: string, endDate: string): Promise<FoodEntry[]> {
  const all = await readCollection<FoodEntry>(STORAGE_KEYS.foodEntries);
  return all.filter((e) => e.date >= startDate && e.date <= endDate);
}

export async function addFoodEntry(entry: Omit<FoodEntry, 'id' | 'createdAt'>): Promise<FoodEntry> {
  const full: FoodEntry = { ...entry, id: generateId(), createdAt: new Date().toISOString() };
  await addItem(STORAGE_KEYS.foodEntries, full);
  await addRecentFood({
    id: full.sourceId ?? full.id,
    name: full.name,
    brand: full.brand,
    servingLabel: full.servingLabel,
    calories: full.calories,
    proteinG: full.proteinG,
    carbG: full.carbG,
    fatG: full.fatG,
    source: full.source,
    sourceId: full.sourceId,
  });
  return full;
}

export async function deleteFoodEntry(id: string): Promise<void> {
  await removeItem<FoodEntry>(STORAGE_KEYS.foodEntries, id);
}

export async function updateFoodEntry(id: string, patch: Partial<FoodEntry>): Promise<void> {
  const all = await readCollection<FoodEntry>(STORAGE_KEYS.foodEntries);
  const next = all.map((e) => (e.id === id ? { ...e, ...patch } : e));
  await writeCollection(STORAGE_KEYS.foodEntries, next);
}

// Recent / frequent foods for quick re-logging
export async function getRecentFoods(): Promise<FoodTemplate[]> {
  return readCollection<FoodTemplate>(STORAGE_KEYS.recentFoods);
}

async function addRecentFood(template: FoodTemplate): Promise<void> {
  const list = await readCollection<FoodTemplate>(STORAGE_KEYS.recentFoods);
  const filtered = list.filter((f) => f.name !== template.name || f.brand !== template.brand);
  const next = [template, ...filtered].slice(0, 30);
  await writeCollection(STORAGE_KEYS.recentFoods, next);
}

// User-created custom foods (saved permanently, searchable)
export async function getCustomFoods(): Promise<FoodTemplate[]> {
  return readCollection<FoodTemplate>(STORAGE_KEYS.customFoods);
}

export async function addCustomFood(food: Omit<FoodTemplate, 'id' | 'source'>): Promise<FoodTemplate> {
  const full: FoodTemplate = { ...food, id: generateId(), source: 'custom' };
  await addItem(STORAGE_KEYS.customFoods, full);
  return full;
}

export async function deleteCustomFood(id: string): Promise<void> {
  await removeItem<FoodTemplate>(STORAGE_KEYS.customFoods, id);
}
