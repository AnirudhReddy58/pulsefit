import AsyncStorage from '../tests/mocks/asyncStorage';
import * as MockFS from '../tests/mocks/expoFileSystem';
import * as MockSharing from '../tests/mocks/expoSharing';
import * as MockPicker from '../tests/mocks/expoDocumentPicker';
import * as MockNotifications from '../tests/mocks/expoNotifications';

import { getDailyEnergy } from '../src/services/dailyEnergy';
import { saveWorkoutSession } from '../src/storage/workoutRepo';
import { addCardioActivity } from '../src/storage/cardioRepo';
import { saveCircuitSession } from '../src/storage/circuitRepo';
import { exportBackup, importBackup } from '../src/storage/backupService';
import { STORAGE_KEYS } from '../src/storage/keys';
import { addWeightLog } from '../src/storage/weightRepo';
import { WorkoutExercise } from '../src/types';

const DATE = '2026-06-10';
const OTHER = '2026-06-11';

beforeEach(() => {
  AsyncStorage.__reset();
  MockFS.__reset();
  MockSharing.__reset();
  MockPicker.__reset();
  MockNotifications.__reset();
});

async function addStrength(date: string, kcal: number) {
  await saveWorkoutSession({
    date,
    name: 'Session',
    startedAt: `${date}T10:00:00.000Z`,
    exercises: [] as WorkoutExercise[],
    caloriesBurned: kcal,
    durationMin: 45,
  });
}

async function addRun(date: string, kcal: number) {
  await addCardioActivity({
    type: 'run',
    date,
    startedAt: `${date}T06:00:00.000Z`,
    finishedAt: `${date}T06:30:00.000Z`,
    durationSec: 1800,
    distanceM: 5000,
    avgPaceSecPerKm: 360,
    caloriesBurned: kcal,
    route: [],
    steps: null,
  });
}

async function addCircuit(date: string, kcal: number) {
  await saveCircuitSession({
    date,
    name: 'HIIT',
    exercises: [{ exerciseId: 'burpee', exerciseName: 'Burpee', workSec: 30 }],
    rounds: 3,
    restSec: 15,
    durationSec: 540,
    caloriesBurned: kcal,
    startedAt: `${date}T07:00:00.000Z`,
    finishedAt: `${date}T07:09:00.000Z`,
  });
}

describe('daily energy accounting', () => {
  it('is zero on a day with nothing logged', async () => {
    expect(await getDailyEnergy(DATE)).toEqual({ strength: 0, cardio: 0, circuit: 0, total: 0 });
  });

  it('counts a GPS run, which Home used to ignore entirely', async () => {
    await addRun(DATE, 420);
    const energy = await getDailyEnergy(DATE);
    expect(energy.cardio).toBe(420);
    expect(energy.total).toBe(420);
  });

  it('counts a circuit session, which nothing outside its own history used to', async () => {
    await addCircuit(DATE, 200);
    const energy = await getDailyEnergy(DATE);
    expect(energy.circuit).toBe(200);
    expect(energy.total).toBe(200);
  });

  it('sums all three sources into one total', async () => {
    await addStrength(DATE, 300);
    await addRun(DATE, 420);
    await addCircuit(DATE, 200);
    const energy = await getDailyEnergy(DATE);
    expect(energy).toEqual({ strength: 300, cardio: 420, circuit: 200, total: 920 });
  });

  it('adds up multiple sessions of the same kind', async () => {
    await addRun(DATE, 200);
    await addRun(DATE, 150);
    expect((await getDailyEnergy(DATE)).cardio).toBe(350);
  });

  it('does not leak energy across dates', async () => {
    await addStrength(DATE, 300);
    await addRun(OTHER, 420);
    await addCircuit(OTHER, 200);

    expect(await getDailyEnergy(DATE)).toMatchObject({ total: 300 });
    expect(await getDailyEnergy(OTHER)).toMatchObject({ total: 620 });
  });

  it('always reports a total equal to its parts', async () => {
    await addStrength(DATE, 111);
    await addRun(DATE, 222);
    await addCircuit(DATE, 333);
    const e = await getDailyEnergy(DATE);
    expect(e.total).toBe(e.strength + e.cardio + e.circuit);
  });
});

describe('restore replaces rather than merges', () => {
  async function backupToFile(): Promise<string> {
    await exportBackup();
    return [...MockFS.__files().keys()][0];
  }

  it('removes data that was absent from the backup', async () => {
    // Export a backup from an essentially empty app...
    const uri = await backupToFile();

    // ...then accumulate data on this device, as a returning user would.
    await addWeightLog('2026-06-01', 82);
    await addStrength(DATE, 300);
    expect(await AsyncStorage.getItem(STORAGE_KEYS.weightLogs)).not.toBeNull();

    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    const result = await importBackup();
    expect(result.success).toBe(true);

    // The dialog promised an overwrite. Previously these survived, because a
    // key that was null in the file was simply skipped on the way back in.
    expect(await AsyncStorage.getItem(STORAGE_KEYS.weightLogs)).toBeNull();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.workoutSessions)).toBeNull();
  });

  it('still restores the values the backup does contain', async () => {
    await addWeightLog('2026-06-01', 82);
    await addRun(DATE, 420);
    const before = await AsyncStorage.getItem(STORAGE_KEYS.weightLogs);

    const uri = await backupToFile();
    AsyncStorage.__reset();
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    await importBackup();

    expect(await AsyncStorage.getItem(STORAGE_KEYS.weightLogs)).toBe(before);
    expect((await getDailyEnergy(DATE)).cardio).toBe(420);
  });

  it('leaves other apps\' storage keys untouched when clearing', async () => {
    await AsyncStorage.setItem('@someotherapp/data', 'keep me');
    const uri = await backupToFile();
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    await importBackup();
    expect(await AsyncStorage.getItem('@someotherapp/data')).toBe('keep me');
  });

  it('rebuilds the notification schedule, which lives in the OS not the backup', async () => {
    const uri = await backupToFile();
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    await importBackup();
    // Reminder settings come back via storage, but the scheduled
    // notifications they describe were only ever on the old device.
    expect(MockNotifications.__cancelCount()).toBeGreaterThan(0);
  });

  it('does not wipe anything when the picked file is not a PulseFit backup', async () => {
    await addWeightLog('2026-06-01', 82);
    const uri = 'file:///mock-cache/foreign.json';
    await MockFS.writeAsStringAsync(uri, JSON.stringify({ app: 'somethingelse', data: {} }));
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });

    const result = await importBackup();
    expect(result.success).toBe(false);
    // A rejected file must not have destroyed the data already on the device.
    expect(await AsyncStorage.getItem(STORAGE_KEYS.weightLogs)).not.toBeNull();
  });

  it('does not wipe anything when the user cancels the picker', async () => {
    await addWeightLog('2026-06-01', 82);
    MockPicker.__setNextResult({ canceled: true });
    await importBackup();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.weightLogs)).not.toBeNull();
  });
});
