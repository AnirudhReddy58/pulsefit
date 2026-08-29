import { BodyMeasurement, MeasurementType } from '../types';
import { addItem, generateId, readCollection, removeItem } from './db';
import { STORAGE_KEYS } from './keys';

export async function getMeasurements(): Promise<BodyMeasurement[]> {
  const all = await readCollection<BodyMeasurement>(STORAGE_KEYS.bodyMeasurements);
  return all.sort((a, b) => a.date.localeCompare(b.date));
}

export async function addMeasurement(
  date: string,
  type: MeasurementType,
  valueCm: number
): Promise<BodyMeasurement> {
  const entry: BodyMeasurement = {
    id: generateId(),
    date,
    type,
    valueCm,
    createdAt: new Date().toISOString(),
  };
  await addItem(STORAGE_KEYS.bodyMeasurements, entry);
  return entry;
}

export async function deleteMeasurement(id: string): Promise<void> {
  await removeItem<BodyMeasurement>(STORAGE_KEYS.bodyMeasurements, id);
}
