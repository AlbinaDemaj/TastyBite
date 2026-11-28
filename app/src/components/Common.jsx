import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Search, Menu as MenuIcon, X, ShoppingBasket, CalendarDays, ChefHat, AlertCircle, RotateCw } from "lucide-react";
import { Button, Modal } from "./ui";
import { useStore, useToast } from "../store/store";
import { sized } from "../lib/api";

/* ---------- data loading ---------- */

/** Runs an async loader and tracks loading / error / data, with a retry. */
export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((data) => alive && setState({ loading: false, error: null, data }))
      .catch((error) => alive && setState({ loading: false, error, data: null }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const retry = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, retry };
}

export function ErrorState({ error, retry }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-crust px-6 py-14 text-center">
      <AlertCircle className="text-tomato" size={32} />
      <p className="mt-3 font-display text-2xl">We couldn't reach the recipe kitchen</p>
      <p className="mt-1 text-nutmeg">{error?.message || "Check your connection and try again."}</p>
      {retry && <Button variant="outline" className="mt-5" onClick={retry}><RotateCw size={16} /> Try again</Button>}
    </div>
  );
}

export const Skeleton = ({ className = "" }) => (
  <div className={`animate-shimmer rounded-2xl bg-[linear-gradient(90deg,#F5EADB_0%,#FBF3E8_50%,#F5EADB_100%)] bg-[length:200%_100%] ${className}`} />
);

export const CardSkeleton = () => (
  <div>
    <Skeleton className="aspect-[4/3] w-full" />
    <Skeleton className="mt-3 h-5 w-3/4" />
    <Skeleton className="mt-2 h-4 w-1/3" />
  </div>
);

/* ---------- recipe card ---------- */

export function SaveButton({ recipe, className = "" }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const on = Boolean(state.saved[recipe.id]);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${recipe.name} from saved` : `Save ${recipe.name}`}
      onClick={(e) => {
        e.preventDefault();
        dispatch({ type: "save/toggle", recipe });
        toast(on ? "Removed from saved recipes" : "Saved to your recipes");
      }}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-card transition hover:scale-110 ${className}`}
    >
      <Heart size={18} className={on ? "fill-tomato text-tomato" : "text-espresso"} />
    </button>
  );
}

export function RecipeCard({ recipe, badge, children }) {
  const { state } = useStore();
  const rating = state.ratings[recipe.id];
  return (
    <article className="group relative">
      <Link to={`/recipe/${recipe.id}`} className="block overflow-hidden rounded-3xl bg-flour">
        {recipe.thumb ? (
          <img src={sized(recipe.thumb, "medium")} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center bg-butter/40"><ChefHat size={48} className="text-espresso/40" /></div>
        )}
      </Link>
      <SaveButton recipe={recipe} className="absolute right-3 top-3" />
      {badge && <span className="absolute left-3 top-3 rounded-full bg-butter px-3 py-1 text-xs font-bold">{badge}</span>}
      <div className="mt-3">
        <Link to={`/recipe/${recipe.id}`} className="font-display text-xl leading-snug hover:text-tomato">{recipe.name}</Link>
        <p className="mt-1 text-sm text-nutmeg">
          {[recipe.category, recipe.area].filter(Boolean).join(" · ")}
          {rating ? <span className="ml-2 text-tomato">{"★".repeat(rating)}</span> : null}
        </p>
        {children}
      </div>
    </article>
  );
}

/* ---------- add to plan ---------- */

export const MEALS = ["breakfast", "lunch", "dinner"];
export const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const weekStart = (offset = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
};
export const weekDays = (offset = 0) => Array.from({ length: 7 }, (_, i) => { const d = weekStart(offset); d.setDate(d.getDate() + i); return d; });

export function AddToPlan({ recipe, open, onClose }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const days = useMemo(() => [...weekDays(0), ...weekDays(1)].filter((d) => d >= new Date(new Date().setHours(0, 0, 0, 0))), []);
  const [date, setDate] = useState(isoDay(days[0]));
  const [meal, setMeal] = useState(recipe?.category === "Breakfast" ? "breakfast" : "dinner");
  const taken = state.plan[date]?.[meal];
  return (
    <Modal open={open} onClose={onClose} label="Add to meal plan">
      <div className="p-6 sm:p-8">
        <h2 className="font-display text-3xl">Add to your plan</h2>
        <p className="mt-1 text-nutmeg">{recipe?.name}</p>
        <p className="mb-2 mt-6 text-sm font-bold">Day</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {days.map((d) => {
            const iso = isoDay(d);
            return (
              <button key={iso} type="button" aria-pressed={date === iso} onClick={() => setDate(iso)} className={`rounded-xl border py-2 text-center text-sm transition ${date === iso ? "border-tomato bg-tomato text-white" : "border-crust bg-white hover:border-espresso"}`}>
                <span className="block text-[11px] font-bold uppercase">{d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                <span className="font-semibold">{d.getDate()}</span>
              </button>
            );
          })}
        </div>
        <p className="mb-2 mt-5 text-sm font-bold">Meal</p>
        <div className="grid grid-cols-3 gap-2">
          {MEALS.map((m) => (
            <button key={m} type="button" aria-pressed={meal === m} onClick={() => setMeal(m)} className={`rounded-xl border py-3 text-sm font-semibold capitalize ${meal === m ? "border-espresso bg-espresso text-cream" : "border-crust bg-white"}`}>{m}</button>
          ))}
        </div>
        {taken && <p className="mt-4 rounded-xl bg-butter/30 px-4 py-3 text-sm">This replaces <b>{taken.name}</b>.</p>}
        <Button
          className="mt-6 w-full"
          onClick={() => {
            dispatch({ type: "plan/set", date, meal, recipe });
            toast(`Planned for ${meal}, ${new Date(`${date}T12:00`).toLocaleDateString("en-GB", { weekday: "long" })}`);
            onClose();
          }}
        >
          <CalendarDays size={16} /> Add to plan
        </Button>
      </div>
    </Modal>
  );
}

/* ---------- chrome ---------- */

const links = [
  { to: "/recipes", label: "Recipes" },
  { to: "/fridge", label: "What's in my fridge?" },
  { to: "/planner", label: "Meal planner" },
  { to: "/tools", label: "Kitchen tools" },
];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="TastyBite — home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-tomato text-white"><ChefHat size={20} /></span>
      <span className="font-display text-2xl">Tasty<span className="text-tomato">Bite</span></span>
    </Link>
  );
}

export function Navbar() {
  const { state } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const listCount = state.list.filter((x) => !x.checked).length;
  const savedCount = Object.keys(state.saved).length;
  useEffect(() => setOpen(false), [pathname]);

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/recipes?q=${encodeURIComponent(q.trim())}`);
    setQ("");
  };
  const icon = "relative flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-espresso/5";

  return (
    <header className="no-print sticky top-0 z-50 border-b border-crust/70 bg-cream/90 backdrop-blur-xl">
      <div className="container-x flex h-[72px] items-center gap-4">
        <Logo />
        <nav className="ml-4 hidden items-center gap-1 xl:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? "bg-espresso text-cream" : "hover:bg-espresso/5"}`}>{l.label}</NavLink>
          ))}
        </nav>
        <form onSubmit={submit} className="ml-auto hidden max-w-xs flex-1 md:block" role="search">
          <label className="relative block">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-nutmeg" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recipes…" aria-label="Search recipes" className="h-11 w-full rounded-full border border-crust bg-white pl-10 pr-4 text-sm outline-none focus:border-tomato" />
          </label>
        </form>
        <div className="ml-auto flex items-center md:ml-0">
          <Link to="/saved" className={icon} aria-label={`Saved recipes, ${savedCount}`}>
            <Heart size={20} />
            {savedCount > 0 && <span className="absolute -right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-tomato px-1 text-[10px] font-bold text-white">{savedCount}</span>}
          </Link>
          <Link to="/list" className={icon} aria-label={`Shopping list, ${listCount} items`}>
            <ShoppingBasket size={20} />
            {listCount > 0 && <span className="absolute -right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-butter px-1 text-[10px] font-bold text-espresso">{listCount}</span>}
          </Link>
          <Button to="/create" size="sm" className="ml-2 hidden sm:inline-flex">Add a recipe</Button>
          <button type="button" className={`${icon} xl:hidden`} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Menu">{open ? <X /> : <MenuIcon />}</button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden border-t border-crust xl:hidden">
            <div className="container-x flex flex-col py-3">
              <form onSubmit={submit} className="py-3 md:hidden" role="search">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recipes…" aria-label="Search recipes" className="h-12 w-full rounded-full border border-crust bg-white px-5 outline-none focus:border-tomato" />
              </form>
              {[...links, { to: "/saved", label: "Saved & my recipes" }, { to: "/list", label: "Shopping list" }, { to: "/create", label: "Add a recipe" }].map((l) => (
                <Link key={l.to} to={l.to} className="border-b border-crust/60 py-4 font-display text-2xl">{l.label}</Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="no-print mt-10 bg-espresso text-cream">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="[&_span]:text-cream"><Logo /></div>
          <p className="mt-4 max-w-sm text-cream/65">Find a recipe, plan your week and cook it step by step. Everything you save stays on this device.</p>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-butter">Cook</h3>
          <ul className="mt-4 space-y-2 text-sm text-cream/75">
            {[["/recipes", "All recipes"], ["/fridge", "Fridge search"], ["/recipes?category=Vegetarian", "Vegetarian"], ["/recipes?category=Dessert", "Desserts"]].map(([to, l]) => <li key={to}><Link to={to} className="hover:text-cream">{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-butter">Plan</h3>
          <ul className="mt-4 space-y-2 text-sm text-cream/75">
            {[["/planner", "Meal planner"], ["/list", "Shopping list"], ["/saved", "Saved recipes"], ["/tools", "Conversions & tips"]].map(([to, l]) => <li key={to}><Link to={to} className="hover:text-cream">{l}</Link></li>)}
          </ul>
        </div>
      </div>
      <div className="container-x flex flex-col gap-2 border-t border-cream/10 py-6 text-xs text-cream/45 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} TastyBite. A portfolio project by Albina Demaj.</p>
        <p>Recipes and photos from <a className="underline" href="https://www.themealdb.com" target="_blank" rel="noreferrer">TheMealDB</a>.</p>
      </div>
    </footer>
  );
}
