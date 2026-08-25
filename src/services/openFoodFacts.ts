import { FoodTemplate } from '../types';

// Open Food Facts -- free, open, no API key required.
// Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
const SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';
const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product';

interface OffNutriments {
  'energy-kcal_100g'?: number;
  'energy-kcal_serving'?: number;
  proteins_100g?: number;
  proteins_serving?: number;
  carbohydrates_100g?: number;
  carbohydrates_serving?: number;
  fat_100g?: number;
  fat_serving?: number;
}

interface OffProduct {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  serving_size?: string;
  image_front_small_url?: string;
  image_url?: string;
  nutriments?: OffNutriments;
}

function round1(n: number | undefined | null): number {
  if (typeof n !== 'number' || Number.isNaN(n)) return 0;
  return Math.round(n * 10) / 10;
}

function productToTemplate(p: OffProduct): FoodTemplate | null {
  const name = p.product_name_en || p.product_name;
  if (!name || !name.trim()) return null;
  const nutriments = p.nutriments || {};

  // Prefer per-serving values when the product declares a serving size and
  // per-serving nutriments exist; otherwise fall back to per-100g and label
  // the serving as "100 g" so the numbers stay honest.
  const hasServing = !!p.serving_size && typeof nutriments['energy-kcal_serving'] === 'number';

  const calories = hasServing
    ? nutriments['energy-kcal_serving'] ?? 0
    : nutriments['energy-kcal_100g'] ?? 0;
  const proteinG = hasServing
    ? nutriments.proteins_serving ?? 0
    : nutriments.proteins_100g ?? 0;
  const carbG = hasServing
    ? nutriments.carbohydrates_serving ?? 0
    : nutriments.carbohydrates_100g ?? 0;
  const fatG = hasServing ? nutriments.fat_serving ?? 0 : nutriments.fat_100g ?? 0;

  if (!calories && !proteinG && !carbG && !fatG) return null;

  return {
    id: `off:${p.code ?? name}`,
    name: name.trim(),
    brand: p.brands?.split(',')[0]?.trim(),
    servingLabel: hasServing ? p.serving_size! : '100 g',
    calories: Math.round(calories),
    proteinG: round1(proteinG),
    carbG: round1(carbG),
    fatG: round1(fatG),
    source: 'off',
    sourceId: p.code,
    imageUrl: p.image_front_small_url || p.image_url,
  };
}

export async function searchFoods(query: string, signal?: AbortSignal): Promise<FoodTemplate[]> {
  const url = `${SEARCH_URL}?search_terms=${encodeURIComponent(
    query
  )}&search_simple=1&action=process&json=1&page_size=25&fields=code,product_name,product_name_en,brands,serving_size,image_front_small_url,image_url,nutriments`;

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Open Food Facts search failed: ${res.status}`);
  const data = await res.json();
  const products: OffProduct[] = data?.products ?? [];
  return products
    .map(productToTemplate)
    .filter((t): t is FoodTemplate => t !== null)
    .slice(0, 20);
}

export async function lookupBarcode(barcode: string): Promise<FoodTemplate | null> {
  const url = `${PRODUCT_URL}/${encodeURIComponent(barcode)}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open Food Facts lookup failed: ${res.status}`);
  const data = await res.json();
  if (data?.status !== 1 || !data?.product) return null;
  return productToTemplate(data.product);
}
