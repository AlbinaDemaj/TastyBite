/* Measures, scaling, steps, timers, aisles and conversions. */

const UNICODE_FRACTIONS = { "½": 0.5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 0.25, "¾": 0.75, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };

const UNIT_ALIASES = [
  ["tbsp", /^(tbsp|tbs|tblsp|tablespoons?|tbls)\.?$/i],
  ["tsp", /^(tsp|teaspoons?|tspn)\.?$/i],
  ["cup", /^cups?$/i],
  ["g", /^(g|gr|grams?|gm)$/i],
  ["kg", /^(kg|kilos?|kilograms?)$/i],
  ["ml", /^(ml|millilitres?|milliliters?)$/i],
  ["l", /^(l|litres?|liters?)$/i],
  ["oz", /^(oz|ounces?)$/i],
  ["lb", /^(lb|lbs|pounds?)$/i],
  ["clove", /^cloves?$/i],
  ["pinch", /^pinch(es)?$/i],
  ["can", /^(cans?|tins?)$/i],
];

/**
 * "1 1/2 cups chopped" -> { qty: 1.5, unit: "cup", rest: "chopped" }
 * "200g" -> { qty: 200, unit: "g" }; "To taste" -> { qty: null, rest: "To taste" }
 */
export function parseMeasure(raw = "") {
  let s = raw.trim().replace(/(\d)([a-zA-Z])/, "$1 $2");
  for (const [ch, v] of Object.entries(UNICODE_FRACTIONS)) s = s.replace(new RegExp(`(\\d)?\\s*${ch}`), (_, d) => ` ${(d ? Number(d) : 0) + v} `).trim();
  const m = s.match(/^(\d+(?:\.\d+)?)(?:\s+(\d+)\/(\d+))?(?:\s*\/\s*(\d+))?(?:\s*-\s*\d+(?:\.\d+)?)?\s*(.*)$/);
  if (!m) return { qty: null, unit: "", rest: raw.trim() };
  let qty = Number(m[1]);
  if (m[2]) qty += Number(m[2]) / Number(m[3]);
  else if (m[4]) qty = Number(m[1]) / Number(m[4]);
  const words = m[5].trim().split(/\s+/);
  const unit = UNIT_ALIASES.find(([, re]) => re.test(words[0] || ""))?.[0] || "";
  return { qty, unit, rest: (unit ? words.slice(1) : words).join(" ").trim() };
}

const NICE = [[0.125, "⅛"], [0.25, "¼"], [1 / 3, "⅓"], [0.375, "⅜"], [0.5, "½"], [0.625, "⅝"], [2 / 3, "⅔"], [0.75, "¾"]];

export function formatQty(q, unit) {
  if (q == null) return "";
  if (["g", "ml"].includes(unit) || q >= 20) return String(Math.round(q / (q >= 100 ? 5 : 1)) * (q >= 100 ? 5 : 1));
  const whole = Math.floor(q);
  const frac = q - whole;
  // Closest kitchen fraction, if it is close enough to be honest.
  const near = [...NICE].sort((a, b) => Math.abs(a[0] - frac) - Math.abs(b[0] - frac))[0];
  const nearOk = Math.abs(near[0] - frac) < 0.06;
  if (frac < 0.06) return String(whole || (q > 0 ? Math.round(q * 100) / 100 : 0));
  if (frac > 0.94) return String(whole + 1);
  if (nearOk) return `${whole ? `${whole} ` : ""}${near[1]}`;
  return String(Math.round(q * 10) / 10);
}

const PLURAL = { cup: "cups", clove: "cloves", can: "cans", pinch: "pinches" };

export function scaleMeasure(raw, factor) {
  const p = parseMeasure(raw);
  if (p.qty == null || factor === 1) return raw;
  const q = p.qty * factor;
  const unit = p.unit ? (q > 1 && PLURAL[p.unit] ? PLURAL[p.unit] : p.unit) : "";
  return [formatQty(q, p.unit), unit, p.rest].filter(Boolean).join(" ");
}

/* ---------- instructions ---------- */

/** Split TheMealDB's free text into clean steps. */
export function toSteps(text = "") {
  let parts = text
    .replace(/\r/g, "")
    .split(/\n+/)
    .map((s) => s.replace(/^\s*(step\s*\d+[:.)]?|\d+[.)]\s+|[-•▢]\s*)/i, "").trim())
    .filter((s) => s.length > 2 && !/^step\s*\d*$/i.test(s));
  // One giant paragraph? Split into sentences, grouped two at a time.
  if (parts.length <= 2 && text.length > 400) {
    const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
    parts = [];
    for (let i = 0; i < sentences.length; i += 2) parts.push(sentences.slice(i, i + 2).join("").trim());
  }
  return parts;
}

/** Durations mentioned in a step, in seconds: "10-12 minutes" -> 720. */
export function findTimers(step) {
  const out = [];
  const re = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;
  let m;
  while ((m = re.exec(step))) {
    const n = Number(m[2] || m[1]);
    const u = m[3].toLowerCase();
    const secs = u.startsWith("h") ? n * 3600 : u.startsWith("m") ? n * 60 : n;
    if (secs >= 30 && secs <= 6 * 3600) out.push({ label: m[0], secs });
  }
  return out;
}

export const fmtClock = (secs) => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};

/** Rough total time from the steps, for "about 45 min" labels. */
export const estimateMinutes = (steps) => {
  const t = steps.reduce((s, st) => s + findTimers(st).reduce((a, x) => a + x.secs, 0), 0) / 60;
  return Math.max(15, Math.round((t + steps.length * 4) / 5) * 5);
};

/* ---------- shopping list ---------- */

const AISLES = [
  ["Produce", /onion|garlic|tomato|potato|carrot|pepper|lettuce|spinach|lemon|lime|apple|banana|ginger|chilli|chili|herb|parsley|coriander|cilantro|basil|mint|thyme|rosemary|leek|celery|mushroom|courgette|zucchini|aubergine|eggplant|cabbage|broccoli|cauliflower|avocado|cucumber|shallot|spring onion|scallion|kale|pea|bean sprout|squash|pumpkin|orange|berr|fruit|salad/i],
  ["Meat & fish", /chicken|beef|pork|lamb|bacon|sausage|mince|steak|turkey|duck|ham|fish|salmon|tuna|prawn|shrimp|cod|haddock|mussel|squid|anchov|chorizo|veal|goat/i],
  ["Dairy & eggs", /milk|cream|butter|cheese|yogurt|yoghurt|egg|parmesan|mozzarella|cheddar|feta|ricotta|mascarpone|ghee/i],
  ["Bakery & grains", /bread|flour|rice|pasta|spaghetti|noodle|oats|couscous|tortilla|pastry|breadcrumb|quinoa|bulgur|semolina|lasagne|penne/i],
  ["Spices & seasoning", /salt|pepper|cumin|paprika|turmeric|cinnamon|nutmeg|oregano|chili powder|garam|curry|spice|clove|cardamom|bay lea|stock|bouillon|vanilla|saffron|seasoning/i],
  ["Tins & jars", /tin|can|tomato puree|tomato paste|passata|chickpea|beans|lentil|coconut milk|sauce|ketchup|mustard|mayonnaise|honey|syrup|jam|vinegar|oil|soy|olive/i],
  ["Baking & sweet", /sugar|chocolate|cocoa|baking|yeast|gelatin|icing|caster|syrup|almond|walnut|nut|raisin|date/i],
];
export const aisleOf = (name) => AISLES.find(([, re]) => re.test(name))?.[0] || "Other";
export const AISLE_ORDER = [...AISLES.map(([a]) => a), "Other"];

/* ---------- conversions ---------- */

export const conversions = {
  // grams per US cup for common ingredients
  ingredients: { "Plain flour": 125, "Caster sugar": 200, "Brown sugar": 220, "Icing sugar": 120, Butter: 227, Rice: 185, Oats: 90, Honey: 340, Milk: 240, Water: 240, "Cocoa powder": 85, "Grated cheese": 100 },
  tbspPerCup: 16,
  tspPerTbsp: 3,
};
