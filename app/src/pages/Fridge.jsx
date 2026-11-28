import { useMemo, useState } from "react";
import { Refrigerator, X, Plus, Sparkles } from "lucide-react";
import { Button, Empty } from "../components/ui";
import { CardSkeleton, ErrorState, RecipeCard, useAsync } from "../components/Common";
import { api } from "../lib/api";

const STAPLES = ["Chicken", "Eggs", "Rice", "Pasta", "Potatoes", "Onion", "Garlic", "Tomatoes", "Beef", "Salmon", "Cheese", "Mushrooms", "Spinach", "Lemon", "Butter", "Milk"];

/*
 * Each chosen ingredient is looked up separately; recipes are then ranked by
 * how many of the chosen ingredients they use.
 */
async function rank(chosen) {
  const lists = await Promise.all(chosen.map((c) => api.filter("ingredient", c).then((l) => ({ c, l }))));
  const map = new Map();
  for (const { c, l } of lists) {
    for (const r of l) {
      const cur = map.get(r.id) || { ...r, uses: [] };
      cur.uses.push(c);
      map.set(r.id, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.uses.length - a.uses.length || a.name.localeCompare(b.name));
}

export default function Fridge() {
  const [chosen, setChosen] = useState(["Chicken", "Garlic"]);
  const [input, setInput] = useState("");
  const [all, setAll] = useState(false);
  const ingredients = useAsync(() => api.ingredients(), []);
  const res = useAsync(() => (chosen.length ? rank(chosen) : Promise.resolve([])), [chosen.join("|")]);

  const known = useMemo(() => new Map((ingredients.data || []).map((i) => [i.toLowerCase(), i])), [ingredients.data]);
  const add = (name) => {
    const proper = known.get(name.trim().toLowerCase()) || name.trim();
    if (!proper || chosen.some((c) => c.toLowerCase() === proper.toLowerCase())) return;
    setChosen((c) => [...c, proper].slice(0, 8));
    setInput("");
  };
  const results = (res.data || []).filter((r) => !all || r.uses.length === chosen.length);
  const unknown = input.trim() && !known.has(input.trim().toLowerCase()) && ingredients.data;

  return (
    <div className="container-x py-10">
      <div className="grid items-start gap-10 lg:grid-cols-[400px_1fr]">
        <aside className="card p-6 lg:sticky lg:top-24">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-butter"><Refrigerator /></span>
          <h1 className="mt-4 font-display text-4xl">What's in your fridge?</h1>
          <p className="mt-2 text-nutmeg">Add up to 8 ingredients. We'll find recipes that use the most of them.</p>
          <form onSubmit={(e) => { e.preventDefault(); add(input); }} className="mt-5 flex gap-2">
            <input list="fridge-ingredients" value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. courgette" aria-label="Add an ingredient" className="h-12 min-w-0 flex-1 rounded-2xl border border-crust bg-white px-4 outline-none focus:border-tomato" />
            <Button type="submit" disabled={!input.trim() || chosen.length >= 8} aria-label="Add ingredient"><Plus size={18} /></Button>
            <datalist id="fridge-ingredients">{(ingredients.data || []).map((i) => <option key={i} value={i} />)}</datalist>
          </form>
          {unknown && <p className="mt-2 text-xs text-nutmeg">Not in our ingredient list. Pick a suggestion for best results.</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            {chosen.map((c) => (
              <button key={c} type="button" onClick={() => setChosen((x) => x.filter((y) => y !== c))} className="flex items-center gap-1.5 rounded-full bg-espresso px-3 py-1.5 text-sm font-semibold text-cream">{c} <X size={14} /></button>
            ))}
          </div>
          <p className="mb-2 mt-6 text-xs font-bold uppercase tracking-widest text-nutmeg">Quick add</p>
          <div className="flex flex-wrap gap-2">
            {STAPLES.filter((s) => !chosen.includes(s)).map((s) => <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-crust bg-white px-3 py-1.5 text-sm hover:border-tomato">+ {s}</button>)}
          </div>
          <label className="mt-6 flex items-center gap-3 text-sm font-semibold">
            <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="h-4 w-4 accent-[#E85D3F]" /> Only recipes that use everything
          </label>
          {chosen.length > 0 && <Button variant="ghost" size="sm" className="mt-3" onClick={() => setChosen([])}>Clear all</Button>}
        </aside>

        <section>
          {!chosen.length ? (
            <Empty icon={Refrigerator} title="Add an ingredient to start" text="Try chicken, rice and lemon." />
          ) : res.loading ? (
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}</div>
          ) : res.error ? (
            <ErrorState error={res.error} retry={res.retry} />
          ) : results.length === 0 ? (
            <Empty icon={Sparkles} title="No recipe uses all of those" text="Untick “use everything”, or remove an ingredient." />
          ) : (
            <>
              <p className="mb-6 text-nutmeg"><b className="text-espresso">{results.length}</b> recipes · best matches first</p>
              <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3">
                {results.slice(0, 30).map((r) => (
                  <RecipeCard key={r.id} recipe={r} badge={`Uses ${r.uses.length}/${chosen.length}`}>
                    <p className="mt-1 text-xs text-nutmeg">With {r.uses.join(", ").toLowerCase()}</p>
                  </RecipeCard>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
