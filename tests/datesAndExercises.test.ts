import { todayStr, toDateStr, shiftDate, friendlyDateLabel, isFutureDate, DATE_FMT } from '../src/utils/dates';
import {
  searchExercises,
  getExerciseCategories,
  getExerciseEquipment,
  mergeExerciseLibraries,
} from '../src/storage/exerciseRepo';
import { LOCAL_EXERCISES } from '../src/data/localExercises';
import { Exercise } from '../src/types';

describe('date helpers', () => {
  it('formats today as yyyy-MM-dd', () => {
    expect(DATE_FMT).toBe('yyyy-MM-dd');
    expect(todayStr()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('formats an arbitrary date consistently', () => {
    expect(toDateStr(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toDateStr(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('shifts forwards and backwards', () => {
    expect(shiftDate('2026-01-10', 1)).toBe('2026-01-11');
    expect(shiftDate('2026-01-10', -1)).toBe('2026-01-09');
    expect(shiftDate('2026-01-10', 0)).toBe('2026-01-10');
  });

  it('rolls over month and year boundaries', () => {
    expect(shiftDate('2026-01-31', 1)).toBe('2026-02-01');
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('handles a leap year', () => {
    expect(shiftDate('2028-02-28', 1)).toBe('2028-02-29');
    expect(shiftDate('2028-02-29', 1)).toBe('2028-03-01');
  });

  it('is reversible across long spans', () => {
    expect(shiftDate(shiftDate('2026-06-15', 200), -200)).toBe('2026-06-15');
  });

  it('labels today and yesterday in words, older dates by date', () => {
    expect(friendlyDateLabel(todayStr())).toBe('Today');
    expect(friendlyDateLabel(shiftDate(todayStr(), -1))).toBe('Yesterday');
    expect(friendlyDateLabel('2020-03-04')).toBe('Wed, Mar 4');
  });

  it('recognises future dates', () => {
    expect(isFutureDate(shiftDate(todayStr(), 1))).toBe(true);
    expect(isFutureDate(todayStr())).toBe(false);
    expect(isFutureDate(shiftDate(todayStr(), -1))).toBe(false);
  });

  it('sorts lexicographically in true chronological order', () => {
    // The whole storage layer relies on this property for sorting by date.
    const dates = ['2026-12-31', '2026-01-02', '2026-01-10', '2025-06-05'];
    expect([...dates].sort()).toEqual(['2025-06-05', '2026-01-02', '2026-01-10', '2026-12-31']);
  });
});

const sample: Exercise[] = [
  {
    id: '1',
    name: 'Barbell Bench Press',
    categoryId: 1,
    categoryName: 'Chest',
    muscleNames: ['Pectoralis major'],
    secondaryMuscleNames: ['Triceps'],
    equipmentNames: ['Barbell', 'Bench'],
    description: 'Press the bar.',
    images: [],
    videos: [],
    met: 5,
    source: 'wger',
  },
  {
    id: '2',
    name: 'Bodyweight Squat',
    categoryId: 2,
    categoryName: 'Legs',
    muscleNames: ['Quadriceps'],
    secondaryMuscleNames: [],
    equipmentNames: [],
    description: 'Sit back and down.',
    images: [],
    videos: [],
    met: 4,
    source: 'local',
  },
  {
    id: '3',
    name: 'Dumbbell Row',
    categoryId: 3,
    categoryName: 'Back',
    muscleNames: ['Latissimus dorsi'],
    secondaryMuscleNames: ['Biceps'],
    equipmentNames: ['Dumbbell'],
    description: 'Row to the hip.',
    images: [],
    videos: [],
    met: 5,
    source: 'wger',
  },
];

describe('searchExercises', () => {
  it('returns everything for an empty query and no filters', () => {
    expect(searchExercises(sample, '', null, null)).toHaveLength(3);
  });

  it('matches on name, case-insensitively', () => {
    expect(searchExercises(sample, 'bench', null, null).map((e) => e.id)).toEqual(['1']);
    expect(searchExercises(sample, 'BENCH', null, null).map((e) => e.id)).toEqual(['1']);
  });

  it('matches on muscle and on category', () => {
    expect(searchExercises(sample, 'quadriceps', null, null).map((e) => e.id)).toEqual(['2']);
    expect(searchExercises(sample, 'back', null, null).map((e) => e.id)).toEqual(['3']);
  });

  it('ignores surrounding whitespace', () => {
    expect(searchExercises(sample, '   row   ', null, null).map((e) => e.id)).toEqual(['3']);
  });

  it('filters by category and by equipment', () => {
    expect(searchExercises(sample, '', 'Legs', null).map((e) => e.id)).toEqual(['2']);
    expect(searchExercises(sample, '', null, 'Dumbbell').map((e) => e.id)).toEqual(['3']);
  });

  it('combines a query with a filter', () => {
    expect(searchExercises(sample, 'press', 'Chest', null).map((e) => e.id)).toEqual(['1']);
    expect(searchExercises(sample, 'press', 'Legs', null)).toEqual([]);
  });

  it('returns an empty list rather than throwing when nothing matches', () => {
    expect(searchExercises(sample, 'zzzznotathing', null, null)).toEqual([]);
    expect(searchExercises([], 'anything', null, null)).toEqual([]);
  });
});

describe('exercise facets', () => {
  it('lists unique sorted categories', () => {
    expect(getExerciseCategories(sample)).toEqual(['Back', 'Chest', 'Legs']);
  });

  it('lists unique sorted equipment, flattened across exercises', () => {
    expect(getExerciseEquipment(sample)).toEqual(['Barbell', 'Bench', 'Dumbbell']);
  });

  it('handles an empty library', () => {
    expect(getExerciseCategories([])).toEqual([]);
    expect(getExerciseEquipment([])).toEqual([]);
  });
});

describe('mergeExerciseLibraries', () => {
  const local: Exercise = {
    id: 'local:bodyweight-squat',
    name: 'Bodyweight Squat',
    categoryId: null,
    categoryName: 'Legs',
    muscleNames: ['Quadriceps', 'Glutes'],
    secondaryMuscleNames: [],
    equipmentNames: ['None (bodyweight)'],
    description: '1. Stand with feet shoulder-width apart.',
    images: [],
    videos: [],
    met: 5,
    source: 'local',
  };

  it('backfills a demo photo from a same-named wger entry onto the local exercise', () => {
    // This is the exact bug behind "No demo media available" showing up for
    // Bodyweight Squat even with a working internet connection: wger has a
    // real photo for it, but the old merge threw the wger record away purely
    // because a local exercise of the same name already existed.
    const remote: Exercise = {
      ...local,
      id: '42',
      source: 'wger',
      images: [{ url: 'https://wger.de/media/squat.jpg', isMain: true }],
    };
    const merged = mergeExerciseLibraries([local], [remote]);
    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe('local:bodyweight-squat'); // keeps the curated instructions/id
    expect(merged[0].description).toBe(local.description);
    expect(merged[0].images).toEqual(remote.images);
  });

  it('backfills video the same way as photos', () => {
    const remote: Exercise = { ...local, id: '43', source: 'wger', videos: [{ url: 'https://wger.de/media/squat.mp4', isMain: true }] };
    const merged = mergeExerciseLibraries([local], [remote]);
    expect(merged[0].videos).toEqual(remote.videos);
  });

  it('leaves the local entry alone when no matching wger record has media either', () => {
    const remote: Exercise = { ...local, id: '44', source: 'wger' };
    const merged = mergeExerciseLibraries([local], [remote]);
    expect(merged[0].images).toEqual([]);
    expect(merged[0].videos).toEqual([]);
  });

  it('leaves the local entry alone when nothing with that name exists remotely', () => {
    const merged = mergeExerciseLibraries([local], []);
    expect(merged).toEqual([local]);
  });

  it('never overwrites a local exercise that already ships its own media', () => {
    const localWithMedia: Exercise = { ...local, images: [{ url: 'bundled.jpg', isMain: true }] };
    const remote: Exercise = { ...local, id: '45', source: 'wger', images: [{ url: 'https://wger.de/other.jpg', isMain: true }] };
    const merged = mergeExerciseLibraries([localWithMedia], [remote]);
    expect(merged[0].images).toEqual(localWithMedia.images);
  });

  it('still appends wger-only exercises that have no local counterpart', () => {
    const wgerOnly: Exercise = { ...local, id: '46', name: 'Cable Fly', source: 'wger' };
    const merged = mergeExerciseLibraries([local], [wgerOnly]);
    expect(merged.map((e) => e.id)).toEqual(['local:bodyweight-squat', '46']);
  });

  it('matches names case-insensitively', () => {
    const remote: Exercise = { ...local, id: '47', name: 'BODYWEIGHT SQUAT', source: 'wger', images: [{ url: 'x.jpg', isMain: true }] };
    const merged = mergeExerciseLibraries([local], [remote]);
    expect(merged[0].images).toEqual(remote.images);
  });

  it('only borrows from the first same-named wger match', () => {
    const first: Exercise = { ...local, id: '48', source: 'wger', images: [{ url: 'first.jpg', isMain: true }] };
    const second: Exercise = { ...local, id: '49', source: 'wger', images: [{ url: 'second.jpg', isMain: true }] };
    const merged = mergeExerciseLibraries([local], [first, second]);
    expect(merged[0].images).toEqual(first.images);
  });
});

describe('built-in exercise library', () => {
  it('ships a usable offline set', () => {
    expect(LOCAL_EXERCISES.length).toBeGreaterThanOrEqual(20);
  });

  it('has unique ids', () => {
    const ids = LOCAL_EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every built-in exercise written instructions, since they have no media', () => {
    for (const ex of LOCAL_EXERCISES) {
      expect(ex.name.trim()).toBeTruthy();
      expect(ex.description.trim().length).toBeGreaterThan(20);
      expect(ex.categoryName.trim()).toBeTruthy();
    }
  });

  it('gives every built-in exercise a positive MET so calorie estimates work', () => {
    for (const ex of LOCAL_EXERCISES) {
      expect(typeof ex.met).toBe('number');
      expect(ex.met).toBeGreaterThan(0);
    }
  });

  it('marks them all as local and namespaces their ids', () => {
    for (const ex of LOCAL_EXERCISES) {
      expect(ex.source).toBe('local');
      expect(ex.id.startsWith('local:')).toBe(true);
    }
  });

  it('is searchable by the same code path the library screen uses', () => {
    const categories = getExerciseCategories(LOCAL_EXERCISES);
    expect(categories.length).toBeGreaterThan(1);
    for (const category of categories) {
      expect(searchExercises(LOCAL_EXERCISES, '', category, null).length).toBeGreaterThan(0);
    }
  });
});
