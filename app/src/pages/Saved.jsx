import { useState } from "react";
import { Heart, ChefHat, Flame } from "lucide-react";
import { Button, Empty } from "../components/ui";
import { RecipeCard } from "../components/Common";
import { useStore } from "../store/store";

export default function Saved() {
  const { state } = useStore();
  const [tab, setTab] = useState("saved");
  const [sort, setSort] = useState("recent");
  const saved = Object.values(state.saved).sort((a, b) => (sort === "az" ? a.name.localeCompare(b.name) : sort === "rating" ? (state.ratings[b.id] || 0) - (state.ratings[a.id] || 0) : b.savedAt - a.savedAt));
  const cooked = Object.values(state.cooked).sort((a, b) => b.last - a.last);
  const totalCooked = cooked.reduce((s, c) => s + c.count, 0);
  const tabs = [
    { id: "saved", label: "Saved", icon: Heart, n: saved.length },
    { id: "mine", label: "My recipes", icon: ChefHat, n: state.mine.length },
    { id: "cooked", label: "Cooked", icon: Flame, n: cooked.length },
  ];

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl sm:text-6xl">Your kitchen</h1>
          <p className="mt-2 text-nutmeg">{saved.length} saved · {state.mine.length} of your own · cooked {totalCooked} {totalCooked === 1 ? "time" : "times"}</p>
        </div>
        <Button to="/create">Add your own recipe</Button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition ${tab === t.id ? "bg-espresso text-cream" : "bg-white shadow-card"}`}>
              <t.icon size={16} /> {t.label} {t.n > 0 && <span className="opacity-60">{t.n}</span>}
            </button>
          ))}
        </div>
        {tab === "saved" && saved.length > 1 && (
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort saved recipes" className="h-10 rounded-full border border-crust bg-white px-4 text-sm font-semibold">
            <option value="recent">Recently saved</option>
            <option value="rating">My rating</option>
            <option value="az">A → Z</option>
          </select>
        )}
      </div>

      <div className="mt-8">
        {tab === "saved" && (saved.length ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {saved.map((r) => (
              <RecipeCard key={r.id} recipe={r}>
                {state.notes[r.id] && <p className="mt-1 line-clamp-2 text-xs italic text-nutmeg">“{state.notes[r.id]}”</p>}
              </RecipeCard>
            ))}
          </div>
        ) : <Empty icon={Heart} title="Nothing saved yet" text="Tap the heart on any recipe to keep it here." action={<Button to="/recipes">Find recipes</Button>} />)}

        {tab === "mine" && (state.mine.length ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">{state.mine.map((r) => <RecipeCard key={r.id} recipe={r} badge="Your recipe" />)}</div>
        ) : <Empty icon={ChefHat} title="No recipes of your own yet" text="Write down family favourites. They'll work with cook mode, the planner and the shopping list." action={<Button to="/create">Write a recipe</Button>} />)}

        {tab === "cooked" && (cooked.length ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {cooked.map((r) => (
              <RecipeCard key={r.id} recipe={r} badge={`Cooked ${r.count}×`}>
                <p className="mt-1 text-xs text-nutmeg">Last on {new Date(r.last).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
              </RecipeCard>
            ))}
          </div>
        ) : <Empty icon={Flame} title="Nothing cooked yet" text="Finish cook mode or tap “I cooked this” on a recipe." />)}
      </div>
    </div>
  );
}
