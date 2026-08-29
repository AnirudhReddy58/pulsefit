import { CircuitSession } from '../types';
import { addItem, generateId, readCollection, removeItem } from './db';
import { STORAGE_KEYS } from './keys';

export async function getCircuitSessions(): Promise<CircuitSession[]> {
  const all = await readCollection<CircuitSession>(STORAGE_KEYS.circuitSessions);
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveCircuitSession(
  session: Omit<CircuitSession, 'id'>
): Promise<CircuitSession> {
  const full: CircuitSession = { ...session, id: generateId() };
  await addItem(STORAGE_KEYS.circuitSessions, full);
  return full;
}

export async function deleteCircuitSession(id: string): Promise<void> {
  await removeItem<CircuitSession>(STORAGE_KEYS.circuitSessions, id);
}
