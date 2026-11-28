import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus, X, ShoppingBasket, Search, Shuffle, Trash2, Loader2 } from "lucide-react";
import { Button, Modal } from "../components/ui";
import { MEALS, isoDay, weekDays } from "../components/Common";
import { useStore, useToast } from "../store/store";
import { api, sized } from "../lib/api";
import { scaleMeasure } from "../lib/kitchen";

function Picker({ slot, onClose }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const saved = Object.values(state.saved);
  const mine = state.mine;
  const pick = (r) => {
    dispatch({ type: "plan/set", date: slot.date, meal: slot.meal, recipe: r });
    toast(`${r.name} planned`);
    onClose();
  };
  const search = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    try {
      setResults(await api.search(q));
    } catch {
      setResults([]);
      toast("Search failed, try again", "error");
    }
    setBusy(false);
  };
  const surprise = async () => {
    setBusy(true);
    try {
      const cat = slot.meal === "breakfast" ? "Breakfast" : ["Chicken", "Pasta", "Vegetarian", "Seafood", "Beef"][Math.floor(Math.random() * 5)];
      const list = await api.filter("category", cat);
      pick({ ...list[Math.floor(Math.random() * list.length)], category: cat });
    } catch {
      toast("Couldn't pick one, try again", "error");
    }
    setBusy(false);
  };
  const Row = ({ r }) => (
    <button type="button" onClick={() => pick(r)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-flour">
      {r.thumb ? <img src={sized(r.thumb, "small")} alt="" className="h-14 w-14 rounded-xl object-cover" /> : <span className="h-14 w-14 rounded-xl bg-butter/50" />}
      <span className="flex-1 font-semibold">{r.name}</span>
      <Plus size={18} className="text-tomato" />
    </button>
  );
  return (
    <Modal open={Boolean(slot)} onClose={onClose} label="Choose a recipe">
      {slot && (
        <div className="p-6 sm:p-8">
          <h2 className="font-display text-3xl capitalize">{slot.meal}, {new Date(`${slot.date}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}</h2>
          <form onSubmit={search} className="mt-5 flex gap-2">
            <label className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-nutmeg" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all recipes" aria-label="Search all recipes" className="h-12 w-full rounded-2xl border border-crust bg-white pl-10 pr-3 outline-none focus:border-tomato" />
            </label>
            <Button type="submit" disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : "Search"}</Button>
          </form>
          <Button variant="outline" size="sm" className="mt-3" onClick={surprise} disabled={busy}><Shuffle size={15} /> Surprise me</Button>
          <div className="mt-5 max-h-[50vh] space-y-5 overflow-y-auto">
            {results && (
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-widest text-nutmeg">Results</p>
                {results.length ? results.slice(0, 12).map((r) => <Row key={r.id} r={r} />) : <p className="text-sm text-nutmeg">Nothing found.</p>}
              </div>
            )}
            {[["Saved", saved], ["My recipes", mine], ["Recently viewed", state.recent]].map(([label, list]) =>
              list.length ? (
                <div key={label}>
                  <p className="mb-1 text-xs font-bold uppercase tracking-widest text-nutmeg">{label}</p>
                  {list.slice(0, 8).map((r) => <Row key={r.id} r={r} />)}
                </div>
              ) : null
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function Planner() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [offset, setOffset] = useState(0);
  const [slot, setSlot] = useState(null);
  const [busy, setBusy] = useState(false);
  const days = useMemo(() => weekDays(offset), [offset]);
  const isos = days.map(isoDay);
  const today = isoDay(new Date());
  const planned = isos.flatMap((d) => MEALS.map((m) => state.plan[d]?.[m]).filter(Boolean));
  const unique = [...new Map(planned.map((r) => [r.id, r])).values()];

  const buildList = async () => {
    setBusy(true);
    try {
      const recipes = await Promise.all(unique.map((r) => (r.id.startsWith("my-") ? state.mine.find((m) => m.id === r.id) : api.lookup(r.id))));
      const items = recipes.filter(Boolean).flatMap((r) => r.ingredients.map((i) => ({ name: i.name, amount: scaleMeasure(i.measure, state.servings / 4), recipe: r.name })));
      dispatch({ type: "list/addMany", items });
      toast(`Added ingredients for ${recipes.length} recipes to your list`);
    } catch {
      toast("Couldn't load every recipe. Try again.", "error");
    }
    setBusy(false);
  };

  const range = `${days[0].toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${days[6].toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl sm:text-6xl">Meal planner</h1>
          <p className="mt-2 text-nutmeg">{planned.length} of 21 meals planned · {range}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-crust bg-white p-1">
            <button type="button" onClick={() => setOffset((o) => o - 1)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-flour" aria-label="Previous week"><ChevronLeft size={18} /></button>
            <button type="button" onClick={() => setOffset(0)} className="px-3 text-sm font-semibold">{offset === 0 ? "This week" : offset === 1 ? "Next week" : offset === -1 ? "Last week" : range}</button>
            <button type="button" onClick={() => setOffset((o) => o + 1)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-flour" aria-label="Next week"><ChevronRight size={18} /></button>
          </div>
          <label className="flex items-center gap-2 rounded-full border border-crust bg-white px-4 py-2 text-sm font-semibold">
            Cooking for
            <select value={state.servings} onChange={(e) => dispatch({ type: "servings", value: Number(e.target.value) })} className="bg-transparent font-bold outline-none" aria-label="People">
              {[1, 2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <Button onClick={buildList} disabled={!unique.length || busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <ShoppingBasket size={16} />} Make shopping list</Button>
          {planned.length > 0 && <Button variant="ghost" size="sm" onClick={() => { if (window.confirm("Clear this week's plan?")) dispatch({ type: "plan/clearWeek", dates: isos }); }}><Trash2 size={15} /> Clear week</Button>}
        </div>
      </div>

      <div className="mt-8 overflow-x-auto pb-2">
        <div className="grid min-w-[980px] grid-cols-[110px_repeat(7,1fr)] gap-2">
          <div />
          {days.map((d, i) => (
            <div key={isos[i]} className={`rounded-2xl px-3 py-2 text-center ${isos[i] === today ? "bg-tomato text-white" : "bg-flour"}`}>
              <p className="text-xs font-bold uppercase">{d.toLocaleDateString("en-GB", { weekday: "short" })}</p>
              <p className="font-display text-xl">{d.getDate()}</p>
            </div>
          ))}
          {MEALS.map((meal) => (
            <div key={meal} className="contents">
              <div className="flex items-center text-sm font-bold capitalize text-nutmeg">{meal}</div>
              {isos.map((iso) => {
                const r = state.plan[iso]?.[meal];
                return r ? (
                  <div key={iso + meal} className="group relative overflow-hidden rounded-2xl bg-white shadow-card">
                    <Link to={`/recipe/${r.id}`}>
                      {r.thumb ? <img src={sized(r.thumb, "small")} alt="" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] bg-butter/40" />}
                      <p className="line-clamp-2 p-2 text-xs font-semibold">{r.name}</p>
                    </Link>
                    <button type="button" onClick={() => dispatch({ type: "plan/set", date: iso, meal })} className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100" aria-label={`Remove ${r.name}`}><X size={14} /></button>
                  </div>
                ) : (
                  <button key={iso + meal} type="button" onClick={() => setSlot({ date: iso, meal })} className="flex min-h-[120px] items-center justify-center rounded-2xl border-2 border-dashed border-crust text-nutmeg transition hover:border-tomato hover:bg-tomato/5 hover:text-tomato" aria-label={`Add ${meal} on ${iso}`}>
                    <Plus />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm text-nutmeg">Tip: save recipes with the heart and they'll be one tap away here.</p>
      <Picker slot={slot} onClose={() => setSlot(null)} />
    </div>
  );
}
