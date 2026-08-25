import { Exercise } from '../types';

// wger -- free, open-source exercise database. https://wger.de/api/v2/
// No API key required for read-only public data.
const BASE = 'https://wger.de/api/v2';

interface WgerImage {
  image: string;
  is_main: boolean;
}
interface WgerVideo {
  video: string;
  is_main: boolean;
}
interface WgerTranslation {
  name: string;
  description: string;
  language: number;
}
interface WgerExerciseInfo {
  id: number;
  uuid: string;
  category: number;
  muscles: number[];
  muscles_secondary: number[];
  equipment: number[];
  images: WgerImage[];
  videos: WgerVideo[];
  translations: WgerTranslation[];
}
interface WgerPage<T> {
  count: number;
  next: string | null;
  results: T[];
}
interface WgerCategory {
  id: number;
  name: string;
}
interface WgerEquipment {
  id: number;
  name: string;
}
interface WgerMuscle {
  id: number;
  name: string;
  name_en: string;
}
interface WgerLanguage {
  id: number;
  code: string;
  full_name?: string;
}

function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<\/(p|li|div|br)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Rough MET (metabolic equivalent) estimate by category, used for
// calories-burned math. wger doesn't provide MET values, so this is a
// reasonable approximation consistent with published exercise-science
// tables (Compendium of Physical Activities).
const MET_BY_CATEGORY: Record<string, number> = {
  cardio: 8,
  abs: 4,
  arms: 4,
  legs: 6,
  chest: 5,
  back: 5,
  shoulders: 4.5,
  calves: 4,
  'stretching / mobility': 2.5,
};
export function estimateMet(categoryName: string): number {
  return MET_BY_CATEGORY[categoryName?.toLowerCase()] ?? 5;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`wger request failed (${res.status}): ${url}`);
  return res.json();
}

let cachedEnglishLanguageId: number | null = null;
async function getEnglishLanguageId(): Promise<number> {
  if (cachedEnglishLanguageId !== null) return cachedEnglishLanguageId;
  try {
    const page = await getJson<WgerPage<WgerLanguage>>(`${BASE}/language/?limit=50&format=json`);
    const en = page.results.find((l) => l.code === 'en');
    cachedEnglishLanguageId = en?.id ?? 2; // 2 is the long-standing default English id in wger's fixtures
  } catch {
    cachedEnglishLanguageId = 2;
  }
  return cachedEnglishLanguageId;
}

export async function fetchCategories(): Promise<Map<number, string>> {
  const page = await getJson<WgerPage<WgerCategory>>(`${BASE}/exercisecategory/?limit=50&format=json`);
  return new Map(page.results.map((c) => [c.id, c.name]));
}

export async function fetchEquipment(): Promise<Map<number, string>> {
  const page = await getJson<WgerPage<WgerEquipment>>(`${BASE}/equipment/?limit=50&format=json`);
  return new Map(page.results.map((e) => [e.id, e.name]));
}

export async function fetchMuscles(): Promise<Map<number, string>> {
  const page = await getJson<WgerPage<WgerMuscle>>(`${BASE}/muscle/?limit=50&format=json`);
  return new Map(page.results.map((m) => [m.id, m.name_en || m.name]));
}

interface Lookups {
  categories: Map<number, string>;
  equipment: Map<number, string>;
  muscles: Map<number, string>;
  languageId: number;
}

function normalizeExercise(raw: WgerExerciseInfo, lookups: Lookups): Exercise | null {
  try {
    const translation =
      raw.translations.find((t) => t.language === lookups.languageId) ?? raw.translations[0];
    if (!translation || !translation.name?.trim()) return null;

    const categoryName = lookups.categories.get(raw.category) ?? 'Other';

    return {
      id: String(raw.id),
      uuid: raw.uuid,
      name: translation.name.trim(),
      categoryId: raw.category ?? null,
      categoryName,
      muscleNames: (raw.muscles ?? []).map((id) => lookups.muscles.get(id)).filter(Boolean) as string[],
      secondaryMuscleNames: (raw.muscles_secondary ?? [])
        .map((id) => lookups.muscles.get(id))
        .filter(Boolean) as string[],
      equipmentNames: (raw.equipment ?? [])
        .map((id) => lookups.equipment.get(id))
        .filter(Boolean) as string[],
      description: stripHtml(translation.description ?? ''),
      images: (raw.images ?? [])
        .filter((img) => !!img.image)
        .map((img) => ({ url: img.image, isMain: !!img.is_main })),
      videos: (raw.videos ?? [])
        .filter((v) => !!v.video)
        .map((v) => ({ url: v.video, isMain: !!v.is_main })),
      met: estimateMet(categoryName),
      source: 'wger',
    };
  } catch (err) {
    console.warn('[wger] failed to normalize exercise', raw?.id, err);
    return null;
  }
}

export interface SyncProgress {
  fetched: number;
  total: number;
}

// Paginate through /exerciseinfo/, normalize, and return the full list.
// Capped to keep the initial sync fast and the on-device cache reasonably
// sized; users can pull-to-refresh later for anything added since.
export async function syncAllExercises(
  onProgress?: (p: SyncProgress) => void,
  cap = 700
): Promise<Exercise[]> {
  const [categories, equipment, muscles, languageId] = await Promise.all([
    fetchCategories(),
    fetchEquipment(),
    fetchMuscles(),
    getEnglishLanguageId(),
  ]);
  const lookups: Lookups = { categories, equipment, muscles, languageId };

  const results: Exercise[] = [];
  let url: string | null = `${BASE}/exerciseinfo/?limit=100&format=json&status=2`;
  let total = 0;

  while (url && results.length < cap) {
    const page: WgerPage<WgerExerciseInfo> = await getJson<WgerPage<WgerExerciseInfo>>(url);
    total = page.count || total;
    for (const raw of page.results) {
      const ex = normalizeExercise(raw, lookups);
      if (ex && ex.images.length + ex.videos.length >= 0) {
        results.push(ex);
      }
    }
    onProgress?.({ fetched: results.length, total });
    url = page.next;
  }

  return results;
}

export async function fetchExerciseCategories(): Promise<string[]> {
  const categories = await fetchCategories();
  return Array.from(categories.values()).sort();
}
