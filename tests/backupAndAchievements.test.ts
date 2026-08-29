import AsyncStorage from '../tests/mocks/asyncStorage';
import * as MockFS from '../tests/mocks/expoFileSystem';
import * as MockSharing from '../tests/mocks/expoSharing';
import * as MockPicker from '../tests/mocks/expoDocumentPicker';

import { exportBackup, importBackup } from '../src/storage/backupService';
import { STORAGE_KEYS } from '../src/storage/keys';
import { saveProfile } from '../src/storage/profileRepo';
import { addFoodEntry } from '../src/storage/foodRepo';
import { addWaterEntry } from '../src/storage/waterRepo';
import { addWeightLog } from '../src/storage/weightRepo';
import { saveWorkoutSession } from '../src/storage/workoutRepo';
import { addCardioActivity } from '../src/storage/cardioRepo';
import { checkAndUnlockAchievements, getUnlockedAchievements } from '../src/storage/achievementsRepo';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { todayStr, shiftDate } from '../src/utils/dates';
import { UserProfile, WorkoutExercise } from '../src/types';

const profile: UserProfile = {
  name: 'Test User',
  gender: 'male',
  age: 30,
  heightCm: 180,
  weightKg: 80,
  activityLevel: 'moderate',
  goal: 'maintain',
  goalRateKgPerWeek: 0,
  units: 'metric',
  calorieGoal: 2700,
  proteinGoalG: 128,
  carbGoalG: 350,
  fatGoalG: 84,
  waterGoalMl: 2800,
  onboarded: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

beforeEach(() => {
  AsyncStorage.__reset();
  MockFS.__reset();
  MockSharing.__reset();
  MockPicker.__reset();
});

/** Populates a realistic spread of user data across the repositories. */
async function seedUserData() {
  await saveProfile(profile);
  await addFoodEntry({
    date: todayStr(),
    mealType: 'breakfast',
    name: 'Oats',
    quantity: 1,
    servingLabel: '100 g',
    source: 'builtin',
    calories: 380,
    proteinG: 13,
    carbG: 67,
    fatG: 7,
  });
  await addWaterEntry(todayStr(), 500);
  await addWeightLog(todayStr(), 80);
  await saveWorkoutSession({
    date: todayStr(),
    name: 'Push day',
    startedAt: `${todayStr()}T10:00:00.000Z`,
    exercises: [] as WorkoutExercise[],
    caloriesBurned: 300,
    durationMin: 45,
  });
}

describe('backup export', () => {
  it('writes a file and hands it to the share sheet', async () => {
    await seedUserData();
    const result = await exportBackup();
    expect(result.success).toBe(true);
    expect(MockFS.__files().size).toBe(1);
    expect(MockSharing.__shared()).toHaveLength(1);
    expect(MockSharing.__shared()[0].options.mimeType).toBe('application/json');
  });

  it('produces an identifiable, versioned payload', async () => {
    await seedUserData();
    await exportBackup();
    const contents = [...MockFS.__files().values()][0];
    const payload = JSON.parse(contents);
    expect(payload.app).toBe('pulsefit');
    expect(typeof payload.version).toBe('number');
    expect(Number.isNaN(Date.parse(payload.exportedAt))).toBe(false);
  });

  it('includes the data the user would actually lose', async () => {
    await seedUserData();
    await exportBackup();
    const payload = JSON.parse([...MockFS.__files().values()][0]);
    for (const key of [
      STORAGE_KEYS.profile,
      STORAGE_KEYS.foodEntries,
      STORAGE_KEYS.waterEntries,
      STORAGE_KEYS.weightLogs,
      STORAGE_KEYS.workoutSessions,
      STORAGE_KEYS.cardioActivities,
      STORAGE_KEYS.workoutTemplates,
      STORAGE_KEYS.bodyMeasurements,
      STORAGE_KEYS.progressPhotos,
      STORAGE_KEYS.unlockedAchievements,
      STORAGE_KEYS.circuitSessions,
      STORAGE_KEYS.customExercises,
    ]) {
      expect(Object.keys(payload.data)).toContain(key);
    }
  });

  it('leaves out the re-downloadable exercise cache and transient session state', async () => {
    await seedUserData();
    await exportBackup();
    const payload = JSON.parse([...MockFS.__files().values()][0]);
    expect(Object.keys(payload.data)).not.toContain(STORAGE_KEYS.exerciseCache);
    expect(Object.keys(payload.data)).not.toContain(STORAGE_KEYS.exerciseCacheMeta);
    expect(Object.keys(payload.data)).not.toContain(STORAGE_KEYS.activeWorkout);
  });

  it('still succeeds when the device has no share sheet available', async () => {
    MockSharing.__setAvailable(false);
    await seedUserData();
    expect((await exportBackup()).success).toBe(true);
    expect(MockSharing.__shared()).toHaveLength(0);
  });

  it('exports cleanly on a brand-new install with nothing logged', async () => {
    const result = await exportBackup();
    expect(result.success).toBe(true);
    const payload = JSON.parse([...MockFS.__files().values()][0]);
    expect(Object.values(payload.data).every((v) => v === null)).toBe(true);
  });
});

describe('backup restore', () => {
  /** Runs a real export, wipes storage, then imports the produced file. */
  async function exportThenWipeThenImport() {
    await exportBackup();
    const [uri] = [...MockFS.__files().keys()];
    AsyncStorage.__reset();
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    return importBackup();
  }

  it('restores every value byte-for-byte after a wipe', async () => {
    await seedUserData();
    const before = new Map(AsyncStorage.__raw());

    const result = await exportThenWipeThenImport();
    expect(result.success).toBe(true);

    for (const [key, value] of before) {
      expect(await AsyncStorage.getItem(key)).toBe(value);
    }
  });

  it('reports how many categories it restored', async () => {
    await seedUserData();
    const result = await exportThenWipeThenImport();
    expect(result.restoredKeys).toBeGreaterThan(0);
  });

  it('survives a full round-trip of a recorded GPS route', async () => {
    await saveProfile(profile);
    const route = [
      { latitude: 51.5, longitude: -0.1, timestamp: 1000, altitude: 12, speed: 2.4 },
      { latitude: 51.5001, longitude: -0.1, timestamp: 2000, altitude: 13, speed: 2.6 },
    ];
    await addCardioActivity({
      type: 'run',
      date: todayStr(),
      startedAt: `${todayStr()}T06:00:00.000Z`,
      finishedAt: `${todayStr()}T06:30:00.000Z`,
      durationSec: 1800,
      distanceM: 5200,
      avgPaceSecPerKm: 346,
      caloriesBurned: 400,
      route,
      steps: 6100,
    });
    const before = await AsyncStorage.getItem(STORAGE_KEYS.cardioActivities);

    await exportThenWipeThenImport();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.cardioActivities)).toBe(before);
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.cardioActivities)) as string)[0].route).toEqual(route);
  });

  it('treats a cancelled file picker as a non-error', async () => {
    MockPicker.__setNextResult({ canceled: true });
    const result = await importBackup();
    expect(result.success).toBe(false);
    expect(result.error).toBe('canceled');
  });

  it('rejects a JSON file that is not a PulseFit backup', async () => {
    const uri = 'file:///mock-cache/other.json';
    await MockFS.writeAsStringAsync(uri, JSON.stringify({ app: 'someotherapp', data: {} }));
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    const result = await importBackup();
    expect(result.success).toBe(false);
    expect(result.error).toContain('PulseFit backup');
  });

  it('rejects a malformed file without throwing', async () => {
    const uri = 'file:///mock-cache/broken.json';
    await MockFS.writeAsStringAsync(uri, 'this is not json at all');
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    const result = await importBackup();
    expect(result.success).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('ignores unknown keys in a hand-edited backup instead of writing them', async () => {
    const uri = 'file:///mock-cache/tampered.json';
    await MockFS.writeAsStringAsync(
      uri,
      JSON.stringify({
        app: 'pulsefit',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: {
          [STORAGE_KEYS.weightLogs]: '[]',
          '@someotherapp/credentials': 'stolen',
          'arbitrary-key': 'nope',
        },
      })
    );
    MockPicker.__setNextResult({ canceled: false, assets: [{ uri }] });
    const result = await importBackup();

    expect(result.success).toBe(true);
    expect(result.restoredKeys).toBe(1);
    expect(await AsyncStorage.getItem('@someotherapp/credentials')).toBeNull();
    expect(await AsyncStorage.getItem('arbitrary-key')).toBeNull();
  });
});

describe('achievement evaluation', () => {
  it('unlocks nothing on a fresh install', async () => {
    await saveProfile(profile);
    const unlocked = await checkAndUnlockAchievements();
    expect(unlocked).toEqual([]);
  });

  it('unlocks the first-food and first-workout milestones once earned', async () => {
    await seedUserData();
    const unlocked = await checkAndUnlockAchievements();
    const ids = unlocked.map((a) => a.id);
    expect(ids).toContain('first-food-log');
    expect(ids).toContain('first-workout');
  });

  it('only reports each achievement as newly unlocked once', async () => {
    await seedUserData();
    const first = await checkAndUnlockAchievements();
    expect(first.length).toBeGreaterThan(0);
    const second = await checkAndUnlockAchievements();
    expect(second).toEqual([]);
    // ...but it stays unlocked.
    expect((await getUnlockedAchievements()).length).toBe(first.length);
  });

  it('awards the 5K badge only for a single activity that actually reached 5 km', async () => {
    await saveProfile(profile);
    const base = {
      type: 'run' as const,
      date: todayStr(),
      startedAt: `${todayStr()}T06:00:00.000Z`,
      finishedAt: `${todayStr()}T06:30:00.000Z`,
      durationSec: 1800,
      avgPaceSecPerKm: 360,
      caloriesBurned: 300,
      route: [],
      steps: null,
    };
    await addCardioActivity({ ...base, distanceM: 3000 });
    await addCardioActivity({ ...base, distanceM: 2500 });
    let ids = (await checkAndUnlockAchievements()).map((a) => a.id);
    expect(ids).toContain('first-gps-activity');
    expect(ids).not.toContain('first-5k'); // 3000 + 2500 must not count as one 5K

    await addCardioActivity({ ...base, distanceM: 5200 });
    ids = (await checkAndUnlockAchievements()).map((a) => a.id);
    expect(ids).toContain('first-5k');
  });

  it('unlocks streak badges at the right thresholds', async () => {
    await saveProfile(profile);
    for (let i = 0; i < 3; i++) {
      await addFoodEntry({
        date: shiftDate(todayStr(), -i),
        mealType: 'lunch',
        name: 'Meal',
        quantity: 1,
        servingLabel: '1 serving',
        source: 'custom',
        calories: 500,
        proteinG: 30,
        carbG: 50,
        fatG: 15,
      });
    }
    const ids = (await checkAndUnlockAchievements()).map((a) => a.id);
    expect(ids).toContain('streak-3-food');
    expect(ids).not.toContain('streak-7-food');
    expect(ids).not.toContain('streak-30-food');
  });

  it('only ever unlocks ids that exist in the catalog', async () => {
    await seedUserData();
    await checkAndUnlockAchievements();
    const known = new Set(ACHIEVEMENTS.map((a) => a.id));
    for (const u of await getUnlockedAchievements()) {
      expect(known.has(u.id)).toBe(true);
    }
  });

  it('does not crash before onboarding, when there is no profile yet', async () => {
    await expect(checkAndUnlockAchievements()).resolves.toBeDefined();
  });
});

describe('achievement catalog', () => {
  it('has unique ids', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every achievement a title, description and icon', () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.title.trim()).toBeTruthy();
      expect(a.description.trim()).toBeTruthy();
      expect(a.icon.trim()).toBeTruthy();
    }
  });
});
