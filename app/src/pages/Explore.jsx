import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { Button, Empty } from "../components/ui";
import { CardSkeleton, ErrorState, RecipeCard, useAsync } from "../components/Common";
import { useStore } from "../store/store";
import { api } from "../lib/api";

const PAGE = 16;

/*
 * Recipes can be narrowed by text, category, cuisine and main ingredient at
 * once. TheMealDB filters one thing per request, so each active filter is
 * fetched separately and the results are intersected here.
 */
async function findRecipes({ q, category, area, ingredient }) {
  const lists = [];
  if (q) lists.push(await api.search(q));
  if (category) lists.push(await api.filter("category", category));
  if (area) lists.push(await api.filter("area", area));
  if (ingredient) lists.push(await api.filter("ingredient", ingredient));
  if (!lists.length) {
    // No filter: a varied default made of a few starting letters.
    const letters = await Promise.all(["b", "c", "p", "s"].map((l) => api.byLetter(l)));
    return letters.flat();
  }
  const [first, ...rest] = lists;
  const ids = rest.map((l) => new Set(l.map((r) => r.id)));
  return first.filter((r) => ids.every((set) => set.has(r.id)));
}

export default function Explore() {
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);
  const [draft, setDraft] = useState(params.get("q") || "");
  const [ingDraft, setIngDraft] = useState(params.get("ingredient") || "");
  const f = { q: params.get("q") || "", category: params.get("category") || "", area: params.get("area") || "", ingredient: params.get("ingredient") || "" };
  const sort = params.get("sort") || "relevance";

  const cats = useAsync(() => api.categories(), []);
  const areas = useAsync(() => api.areas(), []);
  const ingredients = useAsync(() => api.ingredients(), []);
  const res = useAsync(() => findRecipes(f), [f.q, f.category, f.area, f.ingredient]);

  // Recipes the user wrote themselves also show up in results.
  const mine = state.mine.filter(
    (r) => (!f.q || r.name.toLowerCase().includes(f.q.toLowerCase())) && (!f.category || r.category === f.category) && (!f.area || r.area === f.area) && (!f.ingredient || r.ingredients.some((i) => i.name.toLowerCase().includes(f.ingredient.toLowerCase())))
  );

  const list = useMemo(() => {
    const all = [...mine, ...(res.data || [])];
    if (sort === "az") return [...all].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") return [...all].sort((a, b) => b.name.localeCompare(a.name));
    return all;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res.data, sort, state.mine, f.q, f.category, f.area, f.ingredient]);

  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
    setShown(PAGE);
  };
  const active = [["q", f.q && `“${f.q}”`], ["category", f.category], ["area", f.area], ["ingredient", f.ingredient && `with ${f.ingredient}`]].filter(([, v]) => v);
  const select = "h-12 w-full rounded-2xl border border-crust bg-white px-4 text-sm font-semibold outline-none focus:border-tomato";

  return (
    <div className="container-x py-10">
      <h1 className="font-display text-5xl sm:text-6xl">{f.category || f.area || (f.q ? `“${f.q}”` : "All recipes")}</h1>

      <div className="mt-6 grid gap-3 rounded-3xl bg-flour p-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <form onSubmit={(e) => { e.preventDefault(); set({ q: draft.trim() }); }} className="relative" role="search">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-nutmeg" />
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search by dish name…" aria-label="Search by dish name" className="h-12 w-full rounded-2xl border border-crust bg-white pl-11 pr-4 outline-none focus:border-tomato" />
        </form>
        <select value={f.category} onChange={(e) => set({ category: e.target.value })} className={select} aria-label="Category">
          <option value="">Any category</option>
          {(cats.data || []).map((c) => <option key={c.name}>{c.name}</option>)}
        </select>
        <select value={f.area} onChange={(e) => set({ area: e.target.value })} className={select} aria-label="Cuisine">
          <option value="">Any cuisine</option>
          {(areas.data || []).map((a) => <option key={a}>{a}</option>)}
        </select>
        <form onSubmit={(e) => { e.preventDefault(); set({ ingredient: ingDraft.trim() }); }}>
          <input
            list="ingredient-list"
            value={ingDraft}
            onChange={(e) => {
              setIngDraft(e.target.value);
              // Picking a suggestion applies it straight away; free typing waits for Enter or blur.
              if ((ingredients.data || []).includes(e.target.value)) set({ ingredient: e.target.value });
              if (!e.target.value) set({ ingredient: "" });
            }}
            onBlur={() => ingDraft.trim() !== f.ingredient && set({ ingredient: ingDraft.trim() })}
            placeholder="Main ingredient"
            aria-label="Main ingredient"
            className={select}
          />
          <datalist id="ingredient-list">{(ingredients.data || []).slice(0, 600).map((i) => <option key={i} value={i} />)}</datalist>
        </form>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {active.map(([k, v]) => (
            <button key={k} type="button" onClick={() => { set({ [k]: "" }); if (k === "q") setDraft(""); if (k === "ingredient") setIngDraft(""); }} className="flex items-center gap-1.5 rounded-full bg-espresso px-3 py-1.5 text-sm font-semibold text-cream">{v} <X size={14} /></button>
          ))}
          {active.length > 0 && <button type="button" onClick={() => { setParams({}, { replace: true }); setDraft(""); setIngDraft(""); }} className="text-sm font-semibold underline">Clear all</button>}
          {!res.loading && <span className="text-sm text-nutmeg">{list.length} {list.length === 1 ? "recipe" : "recipes"}</span>}
        </div>
        <select value={sort} onChange={(e) => set({ sort: e.target.value === "relevance" ? "" : e.target.value })} aria-label="Sort" className="h-10 rounded-full border border-crust bg-white px-4 text-sm font-semibold">
          <option value="relevance">Best match</option>
          <option value="az">A → Z</option>
          <option value="za">Z → A</option>
        </select>
      </div>

      <div className="mt-8">
        {res.loading ? (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}</div>
        ) : res.error ? (
          <ErrorState error={res.error} retry={res.retry} />
        ) : list.length === 0 ? (
          <Empty icon={Search} title="No recipes match all of that" text="Try removing one filter. Combining a cuisine and an ingredient is often very specific." action={<Button onClick={() => { setParams({}, { replace: true }); setDraft(""); }}>Clear filters</Button>} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
              {list.slice(0, shown).map((r) => <RecipeCard key={r.id} recipe={{ ...r, category: r.category || f.category, area: r.area || f.area }} badge={r.id.startsWith?.("my-") ? "Your recipe" : undefined} />)}
            </div>
            {shown < list.length && (
              <div className="mt-10 text-center">
                <p className="mb-3 text-sm text-nutmeg">Showing {shown} of {list.length}</p>
                <Button variant="outline" onClick={() => setShown((n) => n + PAGE)}>Show more</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
