import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ArrowRight, Refrigerator, CalendarDays, ShoppingBasket, Timer, ChefHat, Globe2 } from "lucide-react";
import { Button, Reveal } from "../components/ui";
import { CardSkeleton, ErrorState, MEALS, RecipeCard, SaveButton, Skeleton, isoDay, useAsync, weekDays } from "../components/Common";
import { useStore } from "../store/store";
import { api, recipeOfTheDay, sized } from "../lib/api";
import { estimateMinutes, toSteps } from "../lib/kitchen";

const quick = ["Chicken", "Pasta", "Vegan", "Seafood", "Dessert", "Breakfast"];
const flags = { British: "🇬🇧", Italian: "🇮🇹", Mexican: "🇲🇽", Indian: "🇮🇳", Japanese: "🇯🇵", French: "🇫🇷", Greek: "🇬🇷", Turkish: "🇹🇷", Chinese: "🇨🇳", Thai: "🇹🇭", American: "🇺🇸", Moroccan: "🇲🇦", Spanish: "🇪🇸", Croatian: "🇭🇷", Vietnamese: "🇻🇳", Jamaican: "🇯🇲" };

function Hero() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const day = useAsync(() => recipeOfTheDay(), []);
  const r = day.data;
  return (
    <section className="container-x grid items-center gap-10 py-10 lg:grid-cols-[1.1fr_1fr] lg:py-16">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full bg-butter/50 px-4 py-1.5 text-sm font-bold"><ChefHat size={16} /> 300+ real recipes, zero ads</p>
        <h1 className="mt-6 font-display text-5xl leading-[1.02] sm:text-7xl">What are we <span className="text-tomato">cooking</span> tonight?</h1>
        <p className="mt-5 max-w-lg text-lg text-nutmeg">Search by dish or by what's already in your fridge, plan the week in two minutes, and cook step by step with timers that start themselves.</p>
        <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate(`/recipes?q=${encodeURIComponent(q.trim())}`); }} className="mt-8 flex max-w-xl rounded-full border border-crust bg-white p-1.5 shadow-card focus-within:border-tomato" role="search">
          <label className="flex flex-1 items-center gap-3 pl-4">
            <Search size={20} className="text-nutmeg" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “curry”, “lasagne” or “pancakes”" aria-label="Search recipes" className="w-full bg-transparent py-3 outline-none" />
          </label>
          <Button type="submit">Search</Button>
        </form>
        <div className="mt-5 flex flex-wrap gap-2">
          {quick.map((c) => <Link key={c} to={`/recipes?category=${c}`} className="rounded-full border border-crust bg-white px-4 py-2 text-sm font-semibold hover:border-tomato hover:text-tomato">{c}</Link>)}
        </div>
      </div>

      <div className="relative">
        {day.loading ? (
          <Skeleton className="aspect-[4/5] w-full rounded-[2rem]" />
        ) : day.error || !r ? (
          <ErrorState error={day.error} retry={day.retry} />
        ) : (
          <Link to={`/recipe/${r.id}`} className="group relative block overflow-hidden rounded-[2rem] shadow-lift">
            <img src={sized(r.thumb, "large")} alt={r.name} className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105 sm:aspect-[5/5]" />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/10 to-transparent" />
            <span className="absolute left-5 top-5 rounded-full bg-butter px-4 py-1.5 text-sm font-bold">Recipe of the day</span>
            <div className="absolute inset-x-6 bottom-6 text-cream">
              <p className="text-sm font-semibold text-butter">{r.area} · {r.category}</p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl">{r.name}</h2>
              <p className="mt-2 flex gap-4 text-sm text-cream/85"><span className="flex items-center gap-1.5"><Timer size={15} /> about {estimateMinutes(toSteps(r.instructions))} min</span><span>{r.ingredients.length} ingredients</span></p>
            </div>
          </Link>
        )}
        {r && <SaveButton recipe={r} className="absolute right-5 top-5" />}
      </div>
    </section>
  );
}

function Features() {
  const items = [
    { icon: Refrigerator, title: "Cook from your fridge", text: "Pick what you have, we rank recipes by how much you can make.", to: "/fridge" },
    { icon: CalendarDays, title: "Plan the week", text: "Drop recipes into breakfast, lunch and dinner for every day.", to: "/planner" },
    { icon: ShoppingBasket, title: "Shop in one trip", text: "Your plan turns into a list sorted by supermarket aisle.", to: "/list" },
  ];
  return (
    <section className="container-x grid gap-4 py-6 md:grid-cols-3">
      {items.map((it, n) => (
        <Reveal key={it.title} delay={n * 0.06}>
          <Link to={it.to} className="group flex h-full gap-5 rounded-3xl bg-flour p-6 transition hover:bg-butter/40">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-tomato shadow-card"><it.icon /></span>
            <span>
              <span className="block font-display text-xl">{it.title}</span>
              <span className="mt-1 block text-sm text-nutmeg">{it.text}</span>
            </span>
          </Link>
        </Reveal>
      ))}
    </section>
  );
}

function Categories() {
  const cats = useAsync(() => api.categories(), []);
  return (
    <section className="container-x py-14">
      <div className="flex items-end justify-between">
        <h2 className="font-display text-4xl sm:text-5xl">Browse by category</h2>
        <Link to="/recipes" className="flex items-center gap-1 font-semibold text-tomato">All recipes <ArrowRight size={16} /></Link>
      </div>
      {cats.error ? <div className="mt-8"><ErrorState error={cats.error} retry={cats.retry} /></div> : (
        <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
          {(cats.loading ? Array.from({ length: 14 }) : cats.data).map((c, i) =>
            cats.loading ? <Skeleton key={i} className="aspect-square" /> : (
              <Link key={c.name} to={`/recipes?category=${c.name}`} className="group flex flex-col items-center rounded-3xl bg-white p-4 text-center shadow-card transition hover:-translate-y-1">
                <img src={c.thumb} alt="" loading="lazy" className="aspect-[4/3] w-full object-contain transition group-hover:scale-110" />
                <span className="mt-2 text-sm font-bold">{c.name}</span>
              </Link>
            )
          )}
        </div>
      )}
    </section>
  );
}

function Cuisines() {
  const areas = useAsync(() => api.areas(), []);
  return (
    <section className="bg-espresso py-14 text-cream">
      <div className="container-x">
        <h2 className="flex items-center gap-3 font-display text-4xl"><Globe2 className="text-butter" /> Travel by taste</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {(areas.data || []).map((a) => (
            <Link key={a} to={`/recipes?area=${a}`} className="rounded-full border border-cream/20 px-4 py-2 text-sm font-semibold transition hover:border-butter hover:bg-butter hover:text-espresso">{flags[a] ? `${flags[a]} ` : ""}{a}</Link>
          ))}
          {areas.loading && Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-9 w-24 rounded-full opacity-20" />)}
        </div>
      </div>
    </section>
  );
}

function ThisWeek() {
  const { state } = useStore();
  const days = weekDays(0);
  const planned = days.reduce((s, d) => s + Object.keys(state.plan[isoDay(d)] || {}).length, 0);
  const today = isoDay(new Date());
  return (
    <section className="container-x py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-4xl sm:text-5xl">This week</h2>
          <p className="mt-1 text-nutmeg">{planned ? `${planned} of 21 meals planned` : "Nothing planned yet. It takes two minutes."}</p>
        </div>
        <Button to="/planner" variant="outline">Open planner <ArrowRight size={16} /></Button>
      </div>
      <div className="mt-6 grid grid-cols-7 gap-2 overflow-x-auto">
        {days.map((d) => {
          const iso = isoDay(d);
          const dinner = state.plan[iso]?.dinner || state.plan[iso]?.lunch || state.plan[iso]?.breakfast;
          return (
            <Link key={iso} to="/planner" className={`min-w-[90px] rounded-2xl p-3 ${iso === today ? "bg-tomato text-white" : "bg-flour"}`}>
              <p className="text-xs font-bold uppercase">{d.toLocaleDateString("en-GB", { weekday: "short" })} {d.getDate()}</p>
              {dinner ? (
                <>
                  <img src={sized(dinner.thumb, "small")} alt="" className="mt-2 aspect-square w-full rounded-xl object-cover" />
                  <p className="mt-1 line-clamp-2 text-xs font-semibold">{dinner.name}</p>
                </>
              ) : (
                <p className={`mt-6 text-xs ${iso === today ? "text-white/80" : "text-nutmeg"}`}>+ add a meal</p>
              )}
            </Link>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-nutmeg">{MEALS.length} meals a day · plans stay on this device</p>
    </section>
  );
}

function Recent() {
  const { state } = useStore();
  if (!state.recent.length) return null;
  return (
    <section className="container-x py-10">
      <h2 className="font-display text-4xl">Recently viewed</h2>
      <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">{state.recent.slice(0, 4).map((r) => <RecipeCard key={r.id} recipe={r} />)}</div>
    </section>
  );
}

function Popular() {
  const list = useAsync(() => api.filter("category", "Chicken"), []);
  return (
    <section className="container-x py-10">
      <div className="flex items-end justify-between">
        <h2 className="font-display text-4xl sm:text-5xl">Weeknight chicken</h2>
        <Link to="/recipes?category=Chicken" className="flex items-center gap-1 font-semibold text-tomato">See all <ArrowRight size={16} /></Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
        {list.loading ? Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />) : list.error ? <div className="col-span-full"><ErrorState error={list.error} retry={list.retry} /></div> : list.data.slice(0, 8).map((r) => <RecipeCard key={r.id} recipe={{ ...r, category: "Chicken" }} />)}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Features />
      <Categories />
      <Cuisines />
      <ThisWeek />
      <Popular />
      <Recent />
    </>
  );
}
