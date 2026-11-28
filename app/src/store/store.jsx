import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { aisleOf } from "../lib/kitchen";

/*
 * The user's kitchen: saved recipes, notes, ratings, cook history, the week
 * plan, the shopping list and their own recipes. Persisted to localStorage.
 */

const KEY = "tastybite:v1";

const initial = () => ({
  saved: {}, // id -> { id, name, thumb, category, area, savedAt }
  notes: {}, // id -> text
  ratings: {}, // id -> 1..5
  cooked: {}, // id -> { count, last, name, thumb }
  plan: {}, // "YYYY-MM-DD" -> { breakfast|lunch|dinner: snapshot }
  list: [], // { id, name, amount, aisle, checked, recipe }
  mine: [], // user's own recipes in normalised form, id "my-..."
  recent: [],
  servings: 4,
});

const load = () => {
  try {
    return { ...initial(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return initial();
  }
};

export const snapshot = (r) => ({ id: r.id, name: r.name, thumb: r.thumb, category: r.category || "", area: r.area || "" });
const uid = () => Math.random().toString(36).slice(2, 9);

function reducer(s, a) {
  switch (a.type) {
    case "hydrate":
      return a.state;
    case "save/toggle": {
      const saved = { ...s.saved };
      if (saved[a.recipe.id]) delete saved[a.recipe.id];
      else saved[a.recipe.id] = { ...snapshot(a.recipe), savedAt: Date.now() };
      return { ...s, saved };
    }
    case "note":
      return { ...s, notes: { ...s.notes, [a.id]: a.text } };
    case "rate":
      return { ...s, ratings: { ...s.ratings, [a.id]: a.value } };
    case "cooked": {
      const cur = s.cooked[a.recipe.id];
      return { ...s, cooked: { ...s.cooked, [a.recipe.id]: { ...snapshot(a.recipe), count: (cur?.count || 0) + 1, last: Date.now() } } };
    }
    case "recent":
      return { ...s, recent: [snapshot(a.recipe), ...s.recent.filter((r) => r.id !== a.recipe.id)].slice(0, 12) };
    case "servings":
      return { ...s, servings: a.value };

    case "plan/set": {
      const day = { ...(s.plan[a.date] || {}) };
      if (a.recipe) day[a.meal] = snapshot(a.recipe);
      else delete day[a.meal];
      return { ...s, plan: { ...s.plan, [a.date]: day } };
    }
    case "plan/clearWeek": {
      const plan = { ...s.plan };
      a.dates.forEach((d) => delete plan[d]);
      return { ...s, plan };
    }

    case "list/addMany": {
      // Merge identical ingredients from the same recipe instead of duplicating.
      const list = [...s.list];
      for (const it of a.items) {
        const dup = list.find((x) => !x.checked && x.name.toLowerCase() === it.name.toLowerCase() && x.recipe === it.recipe);
        if (dup) continue;
        list.push({ id: uid(), checked: false, aisle: aisleOf(it.name), ...it });
      }
      return { ...s, list };
    }
    case "list/toggle":
      return { ...s, list: s.list.map((x) => (x.id === a.id ? { ...x, checked: !x.checked } : x)) };
    case "list/remove":
      return { ...s, list: s.list.filter((x) => x.id !== a.id) };
    case "list/clearChecked":
      return { ...s, list: s.list.filter((x) => !x.checked) };
    case "list/clearAll":
      return { ...s, list: [] };

    case "mine/save": {
      const exists = s.mine.some((r) => r.id === a.recipe.id);
      return { ...s, mine: exists ? s.mine.map((r) => (r.id === a.recipe.id ? a.recipe : r)) : [a.recipe, ...s.mine] };
    }
    case "mine/delete": {
      const saved = { ...s.saved };
      delete saved[a.id];
      return { ...s, mine: s.mine.filter((r) => r.id !== a.id), saved };
    }

    case "reset":
      return initial();
    default:
      return s;
  }
}

const Ctx = createContext(null);
const ToastCtx = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const skip = useRef(false);
  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Storage full (usually large recipe photos): keep working in memory and tell the page.
      window.dispatchEvent(new CustomEvent("tastybite:storage-full"));
    }
  }, [state]);
  useEffect(() => {
    const on = (e) => {
      if (e.key !== KEY) return;
      skip.current = true;
      dispatch({ type: "hydrate", state: load() });
    };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, tone = "default") => {
    const id = uid();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);
  useEffect(() => {
    const full = () => push("Your browser storage is full. Remove a recipe photo to keep saving.", "error");
    window.addEventListener("tastybite:storage-full", full);
    return () => window.removeEventListener("tastybite:storage-full", full);
  }, [push]);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[95] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-fade-in rounded-full px-5 py-3 text-sm font-semibold shadow-lift ${t.tone === "error" ? "bg-tomato text-white" : "bg-espresso text-cream"}`}>{t.message}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
