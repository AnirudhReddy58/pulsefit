import AsyncStorage from '../tests/mocks/asyncStorage';
import {
  readCollection,
  writeCollection,
  addItem,
  updateItem,
  removeItem,
  readObject,
  writeObject,
  removeObject,
  generateId,
} from '../src/storage/db';
import { STORAGE_KEYS } from '../src/storage/keys';
import {
  getWorkoutSessions,
  saveWorkoutSession,
  deleteWorkoutSession,
  getFavoriteExerciseIds,
  toggleFavoriteExercise,
  getWorkoutTemplates,
  saveWorkoutTemplate,
  deleteWorkoutTemplate,
} from '../src/storage/workoutRepo';
import { getCardioActivities, addCardioActivity, deleteCardioActivity, getCardioActivitiesForDate } from '../src/storage/cardioRepo';
import { getMeasurements, addMeasurement, deleteMeasurement } from '../src/storage/measurementsRepo';
import { getCustomExercises, addCustomExercise, deleteCustomExercise } from '../src/storage/customExerciseRepo';
import { getCircuitSessions, saveCircuitSession, deleteCircuitSession } from '../src/storage/circuitRepo';
import { getUnlockedAchievements, unlockAchievement } from '../src/storage/achievementsRepo';
import { getWeightLogs, addWeightLog, getLatestWeight } from '../src/storage/weightRepo';
import { addWaterEntry, getWaterTotalForDate } from '../src/storage/waterRepo';
import { WorkoutExercise } from '../src/types';

beforeEach(() => AsyncStorage.__reset());

const TEST_KEY = '@test/collection';

describe('db collection helpers', () => {
  it('returns an empty array for a key that was never written', async () => {
    expect(await readCollection(TEST_KEY)).toEqual([]);
  });

  it('round-trips a collection', async () => {
    await writeCollection(TEST_KEY, [{ id: 'a' }, { id: 'b' }]);
    expect(await readCollection(TEST_KEY)).toEqual([{ id: 'a' }, { id: 'b' }]);
  });

  it('appends with addItem without disturbing existing entries', async () => {
    await addItem(TEST_KEY, { id: 'a' });
    await addItem(TEST_KEY, { id: 'b' });
    expect(await readCollection(TEST_KEY)).toEqual([{ id: 'a' }, { id: 'b' }]);
  });

  it('patches only the targeted item with updateItem', async () => {
    await writeCollection(TEST_KEY, [
      { id: 'a', n: 1 },
      { id: 'b', n: 2 },
    ]);
    await updateItem<{ id: string; n: number }>(TEST_KEY, 'a', { n: 99 });
    expect(await readCollection(TEST_KEY)).toEqual([
      { id: 'a', n: 99 },
      { id: 'b', n: 2 },
    ]);
  });

  it('removes only the targeted item', async () => {
    await writeCollection(TEST_KEY, [{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
    await removeItem<{ id: string }>(TEST_KEY, 'b');
    expect(await readCollection(TEST_KEY)).toEqual([{ id: 'a' }, { id: 'c' }]);
  });

  it('is a no-op when removing or updating an id that is not present', async () => {
    await writeCollection(TEST_KEY, [{ id: 'a' }]);
    await removeItem<{ id: string }>(TEST_KEY, 'nope');
    await updateItem<{ id: string }>(TEST_KEY, 'nope', {});
    expect(await readCollection(TEST_KEY)).toEqual([{ id: 'a' }]);
  });

  it('recovers from corrupted JSON instead of throwing', async () => {
    await AsyncStorage.setItem(TEST_KEY, '{not valid json');
    expect(await readCollection(TEST_KEY)).toEqual([]);
  });

  it('recovers when a collection key somehow holds a non-array', async () => {
    await AsyncStorage.setItem(TEST_KEY, JSON.stringify({ oops: true }));
    expect(await readCollection(TEST_KEY)).toEqual([]);
  });

  it('round-trips single objects and clears them', async () => {
    expect(await readObject(TEST_KEY)).toBeNull();
    await writeObject(TEST_KEY, { hello: 'world' });
    expect(await readObject(TEST_KEY)).toEqual({ hello: 'world' });
    await removeObject(TEST_KEY);
    expect(await readObject(TEST_KEY)).toBeNull();
  });

  it('generates ids that do not collide', () => {
    const ids = new Set(Array.from({ length: 2000 }, () => generateId()));
    expect(ids.size).toBe(2000);
  });
});

describe('workoutRepo', () => {
  const base = {
    date: '2026-01-10',
    name: 'Push day',
    startedAt: '2026-01-10T10:00:00.000Z',
    exercises: [] as WorkoutExercise[],
    caloriesBurned: 250,
    durationMin: 45,
  };

  it('saves a session and assigns it an id', async () => {
    const saved = await saveWorkoutSession(base);
    expect(saved.id).toBeTruthy();
    expect(await getWorkoutSessions()).toHaveLength(1);
  });

  it('returns history newest-date first', async () => {
    await saveWorkoutSession({ ...base, date: '2026-01-01' });
    await saveWorkoutSession({ ...base, date: '2026-01-20' });
    await saveWorkoutSession({ ...base, date: '2026-01-10' });
    expect((await getWorkoutSessions()).map((s) => s.date)).toEqual(['2026-01-20', '2026-01-10', '2026-01-01']);
  });

  it('updates in place when saving with an existing id, rather than duplicating', async () => {
    const saved = await saveWorkoutSession(base);
    await saveWorkoutSession({ ...base, id: saved.id, name: 'Renamed' });
    const all = await getWorkoutSessions();
    expect(all).toHaveLength(1);
    expect(all[0].name).toBe('Renamed');
  });

  it('deletes a session', async () => {
    const saved = await saveWorkoutSession(base);
    await deleteWorkoutSession(saved.id);
    expect(await getWorkoutSessions()).toEqual([]);
  });

  it('toggles favourites on and off', async () => {
    expect(await getFavoriteExerciseIds()).toEqual([]);
    await toggleFavoriteExercise('ex-1');
    expect(await getFavoriteExerciseIds()).toEqual(['ex-1']);
    await toggleFavoriteExercise('ex-2');
    expect(await getFavoriteExerciseIds()).toEqual(['ex-1', 'ex-2']);
    await toggleFavoriteExercise('ex-1');
    expect(await getFavoriteExerciseIds()).toEqual(['ex-2']);
  });
});

describe('workout templates', () => {
  const exercises: WorkoutExercise[] = [
    {
      exerciseId: 'bench',
      exerciseName: 'Bench press',
      met: 5,
      sets: [
        { reps: 10, weightKg: 60, completed: true },
        { reps: 8, weightKg: 65, completed: false },
      ],
    },
  ];

  it('saves target reps and weight but drops per-session completion state', async () => {
    const template = await saveWorkoutTemplate('Push day', exercises);
    expect(template.exercises[0].sets).toEqual([
      { reps: 10, weightKg: 60 },
      { reps: 8, weightKg: 65 },
    ]);
    // A template must not carry "completed" -- it describes a plan, not a session.
    expect(JSON.stringify(template)).not.toContain('completed');
  });

  it('preserves the exercise identity needed to rebuild a workout', async () => {
    const template = await saveWorkoutTemplate('Push day', exercises);
    expect(template.exercises[0].exerciseId).toBe('bench');
    expect(template.exercises[0].exerciseName).toBe('Bench press');
    expect(template.exercises[0].met).toBe(5);
  });

  it('lists templates newest first and deletes them', async () => {
    const a = await saveWorkoutTemplate('First', exercises);
    await new Promise((r) => setTimeout(r, 5));
    const b = await saveWorkoutTemplate('Second', exercises);
    expect((await getWorkoutTemplates()).map((t) => t.name)).toEqual(['Second', 'First']);
    await deleteWorkoutTemplate(a.id);
    expect((await getWorkoutTemplates()).map((t) => t.name)).toEqual(['Second']);
    expect(b.id).not.toBe(a.id);
  });

  it('handles a template with no exercises without throwing', async () => {
    const template = await saveWorkoutTemplate('Empty', []);
    expect(template.exercises).toEqual([]);
  });
});

describe('cardioRepo', () => {
  const activity = {
    type: 'run' as const,
    date: '2026-02-01',
    startedAt: '2026-02-01T06:00:00.000Z',
    finishedAt: '2026-02-01T06:30:00.000Z',
    durationSec: 1800,
    distanceM: 5200,
    avgPaceSecPerKm: 346,
    caloriesBurned: 400,
    route: [],
    steps: 6100,
  };

  it('stores and retrieves an activity', async () => {
    const saved = await addCardioActivity(activity);
    expect(saved.id).toBeTruthy();
    const all = await getCardioActivities();
    expect(all).toHaveLength(1);
    expect(all[0].distanceM).toBe(5200);
  });

  it('returns activities newest-started first', async () => {
    await addCardioActivity({ ...activity, startedAt: '2026-02-01T06:00:00.000Z' });
    await addCardioActivity({ ...activity, startedAt: '2026-02-03T06:00:00.000Z' });
    await addCardioActivity({ ...activity, startedAt: '2026-02-02T06:00:00.000Z' });
    const dates = (await getCardioActivities()).map((a) => a.startedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('filters by date', async () => {
    await addCardioActivity({ ...activity, date: '2026-02-01' });
    await addCardioActivity({ ...activity, date: '2026-02-02' });
    expect(await getCardioActivitiesForDate('2026-02-01')).toHaveLength(1);
    expect(await getCardioActivitiesForDate('2026-02-09')).toHaveLength(0);
  });

  it('preserves a recorded route through a save/load round-trip', async () => {
    const route = [
      { latitude: 51.5, longitude: -0.1, timestamp: 1000 },
      { latitude: 51.5001, longitude: -0.1, timestamp: 2000 },
    ];
    await addCardioActivity({ ...activity, route });
    expect((await getCardioActivities())[0].route).toEqual(route);
  });

  it('keeps a null step count null rather than coercing it to zero', async () => {
    await addCardioActivity({ ...activity, steps: null });
    expect((await getCardioActivities())[0].steps).toBeNull();
  });

  it('deletes an activity', async () => {
    const saved = await addCardioActivity(activity);
    await deleteCardioActivity(saved.id);
    expect(await getCardioActivities()).toEqual([]);
  });
});

describe('measurementsRepo', () => {
  it('stores measurements sorted oldest-first for charting', async () => {
    await addMeasurement('2026-03-03', 'waist', 82);
    await addMeasurement('2026-03-01', 'waist', 84);
    await addMeasurement('2026-03-02', 'waist', 83);
    expect((await getMeasurements()).map((m) => m.date)).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
  });

  it('keeps different measurement types separate', async () => {
    await addMeasurement('2026-03-01', 'waist', 82);
    await addMeasurement('2026-03-01', 'chest', 100);
    const all = await getMeasurements();
    expect(all.filter((m) => m.type === 'waist')).toHaveLength(1);
    expect(all.filter((m) => m.type === 'chest')).toHaveLength(1);
  });

  it('deletes a single measurement', async () => {
    const m = await addMeasurement('2026-03-01', 'arm', 35);
    await addMeasurement('2026-03-02', 'arm', 35.5);
    await deleteMeasurement(m.id);
    expect(await getMeasurements()).toHaveLength(1);
  });
});

describe('customExerciseRepo', () => {
  const input = {
    name: 'Zercher squat',
    categoryName: 'Legs',
    muscleNames: ['Quads'],
    secondaryMuscleNames: ['Core'],
    equipmentNames: ['Barbell'],
    description: 'Hold the bar in the crook of your elbows.\nSquat down.',
  };

  it('creates a well-formed Exercise the rest of the app can consume', async () => {
    const ex = await addCustomExercise(input);
    expect(ex.source).toBe('local');
    expect(ex.images).toEqual([]);
    expect(ex.videos).toEqual([]);
    expect(ex.categoryId).toBeNull();
    expect(typeof ex.met).toBe('number');
    expect(ex.met).toBeGreaterThan(0);
    expect(ex.name).toBe('Zercher squat');
  });

  it('namespaces custom ids so they are distinguishable from library ones', async () => {
    const ex = await addCustomExercise(input);
    expect(ex.id.startsWith('local:custom-')).toBe(true);
  });

  it('gives each custom exercise a distinct id', async () => {
    const a = await addCustomExercise(input);
    const b = await addCustomExercise({ ...input, name: 'Another' });
    expect(a.id).not.toBe(b.id);
    expect(await getCustomExercises()).toHaveLength(2);
  });

  it('deletes a custom exercise', async () => {
    const ex = await addCustomExercise(input);
    await deleteCustomExercise(ex.id);
    expect(await getCustomExercises()).toEqual([]);
  });
});

describe('circuitRepo', () => {
  const circuit = {
    date: '2026-04-01',
    name: 'HIIT',
    exercises: [{ exerciseId: 'burpee', exerciseName: 'Burpee', workSec: 30 }],
    rounds: 3,
    restSec: 15,
    durationSec: 540,
    caloriesBurned: 200,
    startedAt: '2026-04-01T07:00:00.000Z',
    finishedAt: '2026-04-01T07:09:00.000Z',
  };

  it('saves and lists circuit sessions newest first', async () => {
    await saveCircuitSession({ ...circuit, date: '2026-04-01' });
    await saveCircuitSession({ ...circuit, date: '2026-04-05' });
    expect((await getCircuitSessions()).map((c) => c.date)).toEqual(['2026-04-05', '2026-04-01']);
  });

  it('preserves the circuit configuration', async () => {
    await saveCircuitSession(circuit);
    const saved = (await getCircuitSessions())[0];
    expect(saved.rounds).toBe(3);
    expect(saved.restSec).toBe(15);
    expect(saved.exercises[0].workSec).toBe(30);
  });

  it('deletes a circuit session', async () => {
    const saved = await saveCircuitSession(circuit);
    await deleteCircuitSession(saved.id);
    expect(await getCircuitSessions()).toEqual([]);
  });
});

describe('achievementsRepo unlocking', () => {
  it('records an unlock with a timestamp', async () => {
    await unlockAchievement('first-workout');
    const unlocked = await getUnlockedAchievements();
    expect(unlocked).toHaveLength(1);
    expect(unlocked[0].id).toBe('first-workout');
    expect(Number.isNaN(Date.parse(unlocked[0].unlockedAt))).toBe(false);
  });

  it('is idempotent -- unlocking twice does not duplicate or re-stamp', async () => {
    await unlockAchievement('first-workout');
    const first = (await getUnlockedAchievements())[0].unlockedAt;
    await unlockAchievement('first-workout');
    const unlocked = await getUnlockedAchievements();
    expect(unlocked).toHaveLength(1);
    expect(unlocked[0].unlockedAt).toBe(first);
  });
});

describe('weight and water repos', () => {
  it('sorts weight logs oldest-first and reports the latest', async () => {
    await addWeightLog('2026-05-03', 80);
    await addWeightLog('2026-05-01', 82);
    await addWeightLog('2026-05-02', 81);
    expect((await getWeightLogs()).map((l) => l.date)).toEqual(['2026-05-01', '2026-05-02', '2026-05-03']);
    expect(await getLatestWeight()).toBe(80);
  });

  it('reports no latest weight before anything is logged', async () => {
    expect(await getLatestWeight()).toBeNull();
  });

  it('accumulates water for a day and keeps days separate', async () => {
    await addWaterEntry('2026-05-01', 250);
    await addWaterEntry('2026-05-01', 500);
    await addWaterEntry('2026-05-02', 250);
    expect(await getWaterTotalForDate('2026-05-01')).toBe(750);
    expect(await getWaterTotalForDate('2026-05-02')).toBe(250);
    expect(await getWaterTotalForDate('2026-05-09')).toBe(0);
  });
});

describe('storage key registry', () => {
  it('has no duplicate underlying keys', () => {
    const values = Object.values(STORAGE_KEYS);
    expect(new Set(values).size).toBe(values.length);
  });

  it('namespaces every key so nothing collides with other apps on the device', () => {
    for (const key of Object.values(STORAGE_KEYS)) {
      expect(key.startsWith('@pulsefit/')).toBe(true);
    }
  });
});
