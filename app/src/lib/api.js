/*
 * TheMealDB client. Responses are cached in memory and in localStorage for a
 * day, so browsing is fast and the same request never goes out twice.
 * https://www.themealdb.com/api.php (free developer key "1")
 */

const BASE = "https://www.themealdb.com/api/json/v1/1/";
const TTL = 24 * 60 * 60 * 1000;
const PREFIX = "tastybite:api:";
const memory = new Map();

function readCache(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const { at, data } = JSON.parse(raw);
    if (Date.now() - at > TTL) return undefined;
    memory.set(key, data);
    return data;
  } catch {
    return undefined;
  }
}

function writeCache(key, data) {
  memory.set(key, data);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Storage full: drop old API entries and keep going with memory only.
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).slice(0, 40).forEach((k) => localStorage.removeItem(k));
  }
}

async function get(path) {
  const cached = readCache(path);
  if (cached !== undefined) return cached;
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`Recipe service error (${res.status})`);
  const json = await res.json();
  writeCache(path, json);
  return json;
}

/** TheMealDB serves resized images: preview/small (~12 KB), medium (~45 KB), large (~75 KB). */
export const sized = (url, size) => (url && url.includes("themealdb.com/images") ? `${url}/${size}` : url);

/* ---------- normalising ---------- */

const decode = (s) => (s || "").replace(/�/g, "½");

export function normalizeMeal(m) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = (m[`strIngredient${i}`] || "").trim();
    if (!name) continue;
    ingredients.push({ name, measure: decode(m[`strMeasure${i}`]).trim() });
  }
  return {
    id: m.idMeal,
    name: m.strMeal,
    category: m.strCategory || "",
    area: m.strArea || "",
    thumb: m.strMealThumb,
    instructions: decode(m.strInstructions),
    ingredients,
    tags: (m.strTags || "").split(",").map((t) => t.trim()).filter(Boolean),
    youtube: m.strYoutube || "",
    source: m.strSource || "",
  };
}

/** Light list item from filter endpoints: { id, name, thumb }. */
const brief = (m) => ({ id: m.idMeal, name: m.strMeal, thumb: m.strMealThumb });

/* ---------- endpoints ---------- */

export const api = {
  async categories() {
    const d = await get("categories.php");
    return d.categories.map((c) => ({ name: c.strCategory, thumb: c.strCategoryThumb, description: c.strCategoryDescription }));
  },
  async areas() {
    const d = await get("list.php?a=list");
    // The API lists a few cuisines twice; keep each once.
    return [...new Set((d.meals || []).map((a) => a.strArea).filter((a) => a && a !== "Unknown"))].sort();
  },
  async ingredients() {
    const d = await get("list.php?i=list");
    return [...new Set((d.meals || []).map((i) => i.strIngredient).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  },
  async search(q) {
    const d = await get(`search.php?s=${encodeURIComponent(q.trim())}`);
    return (d.meals || []).map(normalizeMeal);
  },
  async byLetter(letter) {
    const d = await get(`search.php?f=${letter}`);
    return (d.meals || []).map(normalizeMeal);
  },
  async filter(kind, value) {
    const key = { category: "c", area: "a", ingredient: "i" }[kind];
    const d = await get(`filter.php?${key}=${encodeURIComponent(value.replace(/ /g, "_"))}`);
    return (d.meals || []).map(brief);
  },
  async lookup(id) {
    const d = await get(`lookup.php?i=${id}`);
    return d.meals?.[0] ? normalizeMeal(d.meals[0]) : null;
  },
};

/** A recipe that stays the same all day, chosen from a varied first-letter list. */
export async function recipeOfTheDay() {
  const day = Math.floor(Date.now() / 86400000);
  const letters = "bcfglmprst";
  const list = await api.byLetter(letters[day % letters.length]);
  return list.length ? list[day % list.length] : null;
}
