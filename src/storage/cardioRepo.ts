import { CardioActivity } from '../types';
import { addItem, generateId, readCollection, removeItem } from './db';
import { STORAGE_KEYS } from './keys';

export async function getCardioActivities(): Promise<CardioActivity[]> {
  const all = await readCollection<CardioActivity>(STORAGE_KEYS.cardioActivities);
  return all.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export async function addCardioActivity(
  activity: Omit<CardioActivity, 'id'>
): Promise<CardioActivity> {
  const entry: CardioActivity = { id: generateId(), ...activity };
  await addItem(STORAGE_KEYS.cardioActivities, entry);
  return entry;
}

export async function deleteCardioActivity(id: string): Promise<void> {
  await removeItem<CardioActivity>(STORAGE_KEYS.cardioActivities, id);
}

export async function getCardioActivitiesForDate(date: string): Promise<CardioActivity[]> {
  const all = await readCollection<CardioActivity>(STORAGE_KEYS.cardioActivities);
  return all.filter((a) => a.date === date);
}
