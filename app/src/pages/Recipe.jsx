import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Timer, Users, Minus, Plus, ShoppingBasket, CalendarDays, Printer, Share2, Play, Pause, X, ChevronLeft, ChevronRight, Check, ChefHat, MonitorPlay, Pencil, Trash2, Flame, ListChecks, RotateCcw,
} from "lucide-react";
import { Button, Empty, Field } from "../components/ui";
import { AddToPlan, CardSkeleton, ErrorState, RecipeCard, SaveButton, Skeleton, useAsync } from "../components/Common";
import { useStore, useToast } from "../store/store";
import { api, sized } from "../lib/api";
import { estimateMinutes, findTimers, fmtClock, scaleMeasure, toSteps } from "../lib/kitchen";

const BASE_SERVINGS = 4;

/* ---------- timers ---------- */

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      o.connect(g);
      g.connect(ctx.destination);
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
  } catch {
    /* audio not available */
  }
}

/** Kitchen timers that keep running while you move between steps. */
function useTimers() {
  const toast = useToast();
  const [timers, setTimers] = useState([]);
  useEffect(() => {
    if (!timers.some((t) => t.running)) return undefined;
    const id = setInterval(() => {
      setTimers((list) =>
        list.map((t) => {
          if (!t.running) return t;
          const left = Math.max(0, t.endsAt - Date.now());
          if (left === 0 && !t.done) {
            beep();
            toast(`⏰ ${t.label} is done`);
            return { ...t, left: 0, running: false, done: true };
          }
          return { ...t, left };
        })
      );
    }, 250);
    return () => clearInterval(id);
  }, [timers, toast]);
  const start = useCallback((label, secs) => setTimers((l) => [...l, { id: Math.random(), label, total: secs * 1000, left: secs * 1000, endsAt: Date.now() + secs * 1000, running: true, done: false }]), []);
  const toggle = (id) => setTimers((l) => l.map((t) => (t.id === id ? (t.running ? { ...t, running: false } : { ...t, running: true, endsAt: Date.now() + t.left }) : t)));
  const remove = (id) => setTimers((l) => l.filter((t) => t.id !== id));
  return { timers, start, toggle, remove };
}

function TimerDock({ timers, toggle, remove }) {
  if (!timers.length) return null;
  return (
    <div className="no-print fixed bottom-4 right-4 z-[85] flex flex-col gap-2">
      {timers.map((t) => (
        <div key={t.id} className={`flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lift ${t.done ? "animate-pulse bg-tomato text-white" : "bg-espresso text-cream"}`}>
          <Timer size={18} />
          <div className="min-w-[90px]">
            <p className="text-xs opacity-75">{t.label}</p>
            <p className="font-display text-2xl tabular-nums">{t.done ? "Done!" : fmtClock(Math.ceil(t.left / 1000))}</p>
          </div>
          {!t.done && <button type="button" onClick={() => toggle(t.id)} className="rounded-full p-2 hover:bg-white/10" aria-label={t.running ? "Pause timer" : "Resume timer"}>{t.running ? <Pause size={16} /> : <Play size={16} />}</button>}
          <button type="button" onClick={() => remove(t.id)} className="rounded-full p-2 hover:bg-white/10" aria-label="Remove timer"><X size={16} /></button>
        </div>
      ))}
    </div>
  );
}

/** Step text with its durations turned into one-tap timer buttons. */
function StepText({ text, onTimer, big }) {
  const timers = findTimers(text);
  return (
    <>
      <p className={big ? "font-display text-3xl leading-snug sm:text-4xl" : "leading-relaxed"}>{text}</p>
      {timers.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {timers.map((t, i) => (
            <button key={i} type="button" onClick={() => onTimer(t.label, t.secs)} className={`flex items-center gap-1.5 rounded-full bg-butter font-bold text-espresso transition hover:bg-tomato hover:text-white ${big ? "px-5 py-3 text-lg" : "px-3 py-1.5 text-sm"}`}>
              <Timer size={big ? 20 : 14} /> Start {t.label} timer
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/* ---------- cook mode ---------- */

function CookMode({ recipe, steps, factor, onClose, startTimer, onFinish }) {
  const [i, setI] = useState(0);
  const [showIng, setShowIng] = useState(false);
  const lock = useRef(null);

  useEffect(() => {
    // Keep the screen awake while cooking, where the browser allows it.
    navigator.wakeLock?.request("screen").then((l) => (lock.current = l)).catch(() => {});
    document.body.style.overflow = "hidden";
    return () => {
      lock.current?.release?.();
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const on = (e) => {
      if (e.key === "ArrowRight") setI((x) => Math.min(steps.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [steps.length, onClose]);

  const last = i === steps.length - 1;
  return (
    <motion.div className="fixed inset-0 z-[80] flex flex-col bg-cream" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={`Cook mode: ${recipe.name}`}>
      <div className="flex items-center justify-between border-b border-crust px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-tomato">Cook mode</p>
          <p className="truncate font-display text-xl">{recipe.name}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowIng((v) => !v)}><ListChecks size={16} /> Ingredients</Button>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso text-cream" aria-label="Exit cook mode"><X /></button>
        </div>
      </div>
      <div className="h-1.5 bg-flour"><div className="h-full bg-tomato transition-all" style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>

      <div className="relative flex flex-1 overflow-hidden">
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center overflow-y-auto px-6 py-10">
          <p className="font-bold text-tomato">Step {i + 1} of {steps.length}</p>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="mt-4">
              <StepText text={steps[i]} onTimer={startTimer} big />
            </motion.div>
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {showIng && (
            <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} className="absolute inset-y-0 right-0 w-full max-w-sm overflow-y-auto border-l border-crust bg-white p-6 shadow-lift">
              <h3 className="font-display text-2xl">Ingredients</h3>
              <ul className="mt-4 space-y-2">
                {recipe.ingredients.map((ing, n) => <li key={n} className="flex justify-between gap-3 border-b border-crust/60 pb-2"><span>{ing.name}</span><span className="text-right font-semibold">{scaleMeasure(ing.measure, factor)}</span></li>)}
              </ul>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-crust px-5 py-4">
        <Button variant="outline" size="lg" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft /> Back</Button>
        <p className="hidden text-sm text-nutmeg sm:block">Use ← → keys · the screen stays on</p>
        {last ? (
          <Button size="lg" onClick={onFinish}><Check /> Finished!</Button>
        ) : (
          <Button size="lg" onClick={() => setI(i + 1)}>Next <ChevronRight /></Button>
        )}
      </div>
    </motion.div>
  );
}

/* ---------- page ---------- */

async function loadRecipe(id, mine) {
  if (id.startsWith("my-")) return mine.find((r) => r.id === id) || null;
  return api.lookup(id);
}

export default function Recipe() {
  const { id } = useParams();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const res = useAsync(() => loadRecipe(id, state.mine), [id, state.mine]);
  const r = res.data;
  const [servings, setServings] = useState(state.servings || BASE_SERVINGS);
  const [have, setHave] = useState({});
  const [done, setDone] = useState({});
  const [plan, setPlan] = useState(false);
  const [cooking, setCooking] = useState(false);
  const { timers, start, toggle, remove } = useTimers();

  useEffect(() => {
    if (r) dispatch({ type: "recent", recipe: r });
    setHave({});
    setDone({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r?.id]);

  const similar = useAsync(() => (r?.category ? api.filter("category", r.category) : Promise.resolve([])), [r?.category]);

  if (res.loading) {
    return (
      <div className="container-x grid gap-10 py-10 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-[2rem]" />
        <div><Skeleton className="h-12 w-3/4" /><Skeleton className="mt-4 h-6 w-1/2" /><Skeleton className="mt-10 h-40 w-full" /></div>
      </div>
    );
  }
  if (res.error) return <div className="container-x py-16"><ErrorState error={res.error} retry={res.retry} /></div>;
  if (!r) return <div className="container-x py-16"><Empty icon={ChefHat} title="Recipe not found" text="It may have been removed." action={<Button to="/recipes">Browse recipes</Button>} /></div>;

  const base = r.servings || BASE_SERVINGS;
  const factor = servings / base;
  const steps = r.steps || toSteps(r.instructions);
  const minutes = r.minutes || estimateMinutes(steps);
  const missing = r.ingredients.filter((_, n) => !have[n]);
  const mine = r.id.startsWith("my-");
  const yt = r.youtube && r.youtube.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];
  const rating = state.ratings[r.id] || 0;
  const cooked = state.cooked[r.id];

  const addToList = (items) => {
    dispatch({ type: "list/addMany", items: items.map((ing) => ({ name: ing.name, amount: scaleMeasure(ing.measure, factor), recipe: r.name })) });
    toast(`${items.length} ingredients added to your shopping list`);
  };
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: r.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      /* share cancelled */
    }
  };
  const finish = () => {
    setCooking(false);
    dispatch({ type: "cooked", recipe: r });
    toast("Nice work, chef! Added to your cooking history.");
  };

  return (
    <article className="pb-10">
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_1.05fr]">
        <div className="relative">
          {r.thumb ? <img src={sized(r.thumb, "large")} alt={r.name} className="aspect-square w-full rounded-[2rem] object-cover shadow-lift" /> : <div className="flex aspect-square items-center justify-center rounded-[2rem] bg-butter/40"><ChefHat size={80} className="text-espresso/30" /></div>}
          <SaveButton recipe={r} className="no-print absolute right-5 top-5 !h-12 !w-12" />
        </div>
        <div className="flex flex-col">
          <div className="flex flex-wrap gap-2">
            {r.category && <Link to={`/recipes?category=${r.category}`} className="rounded-full bg-flour px-3 py-1 text-sm font-semibold hover:bg-butter/50">{r.category}</Link>}
            {r.area && <Link to={`/recipes?area=${r.area}`} className="rounded-full bg-flour px-3 py-1 text-sm font-semibold hover:bg-butter/50">{r.area}</Link>}
            {r.tags.slice(0, 3).map((t) => <span key={t} className="rounded-full border border-crust px-3 py-1 text-sm">{t}</span>)}
            {mine && <span className="rounded-full bg-butter px-3 py-1 text-sm font-bold">Your recipe</span>}
          </div>
          <h1 className="mt-4 font-display text-5xl leading-tight sm:text-6xl">{r.name}</h1>
          <div className="mt-5 flex flex-wrap gap-6 text-nutmeg">
            <span className="flex items-center gap-2"><Timer size={18} className="text-tomato" /> about {minutes} min</span>
            <span className="flex items-center gap-2"><ListChecks size={18} className="text-tomato" /> {r.ingredients.length} ingredients · {steps.length} steps</span>
            {cooked && <span className="flex items-center gap-2"><Flame size={18} className="text-tomato" /> cooked {cooked.count}×</span>}
          </div>
          <div className="no-print mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => setCooking(true)}><Play size={18} /> Start cook mode</Button>
            <Button size="lg" variant="outline" onClick={() => setPlan(true)}><CalendarDays size={18} /> Add to plan</Button>
          </div>
          <div className="no-print mt-4 flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => window.print()}><Printer size={16} /> Print</Button>
            <Button variant="ghost" size="sm" onClick={share}><Share2 size={16} /> Share</Button>
            {mine && <Button variant="ghost" size="sm" to={`/create/${r.id}`}><Pencil size={16} /> Edit</Button>}
            {mine && <Button variant="ghost" size="sm" onClick={() => { if (window.confirm("Delete this recipe?")) { dispatch({ type: "mine/delete", id: r.id }); toast("Recipe deleted"); navigate("/saved"); } }}><Trash2 size={16} /> Delete</Button>}
          </div>
          <div className="no-print mt-auto rounded-3xl bg-flour p-5 pt-5">
            <p className="text-sm font-bold">Your rating</p>
            <div className="mt-1 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => dispatch({ type: "rate", id: r.id, value: n === rating ? 0 : n })} className={`text-3xl transition hover:scale-110 ${n <= rating ? "text-tomato" : "text-crust"}`} aria-label={`${n} stars`} aria-pressed={n <= rating}>★</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-10 lg:grid-cols-[380px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl">Ingredients</h2>
              <div className="no-print flex items-center gap-2 rounded-full border border-crust p-1">
                <button type="button" onClick={() => setServings((s) => Math.max(1, s - 1))} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-flour" aria-label="Fewer servings"><Minus size={14} /></button>
                <span className="flex items-center gap-1 text-sm font-bold"><Users size={14} /> {servings}</span>
                <button type="button" onClick={() => setServings((s) => Math.min(24, s + 1))} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-flour" aria-label="More servings"><Plus size={14} /></button>
              </div>
            </div>
            <p className="mt-1 text-xs text-nutmeg">{factor !== 1 ? `Scaled from ${base} to ${servings} servings.` : `Serves about ${base}.`} Tick what you already have.</p>
            <ul className="mt-5 space-y-1">
              {r.ingredients.map((ing, n) => (
                <li key={n}>
                  <label className={`flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 transition hover:bg-flour ${have[n] ? "text-nutmeg line-through" : ""}`}>
                    <input type="checkbox" checked={Boolean(have[n])} onChange={() => setHave((h) => ({ ...h, [n]: !h[n] }))} className="mt-1 h-4 w-4 accent-[#E85D3F]" />
                    <span className="flex-1">{ing.name}</span>
                    <span className="text-right font-semibold">{scaleMeasure(ing.measure, factor)}</span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="no-print mt-5 grid gap-2">
              <Button variant="dark" onClick={() => addToList(missing)} disabled={!missing.length}><ShoppingBasket size={16} /> Add {missing.length === r.ingredients.length ? "all" : `${missing.length} missing`} to list</Button>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl">Method</h2>
            {Object.values(done).some(Boolean) && <button type="button" onClick={() => setDone({})} className="no-print flex items-center gap-1 text-sm font-semibold text-nutmeg hover:text-tomato"><RotateCcw size={14} /> Reset steps</button>}
          </div>
          <ol className="mt-6 space-y-4">
            {steps.map((s, n) => (
              <li key={n} className={`flex gap-4 rounded-3xl p-5 transition ${done[n] ? "bg-flour/60 opacity-60" : "bg-white shadow-card"}`}>
                <button type="button" onClick={() => setDone((d) => ({ ...d, [n]: !d[n] }))} aria-pressed={Boolean(done[n])} aria-label={`Mark step ${n + 1} done`} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold transition ${done[n] ? "bg-basil text-white" : "bg-tomato/10 text-tomato hover:bg-tomato hover:text-white"}`}>
                  {done[n] ? <Check size={18} /> : n + 1}
                </button>
                <div className="flex-1 pt-1.5"><StepText text={s} onTimer={start} /></div>
              </li>
            ))}
          </ol>

          {yt && (
            <div className="no-print mt-10">
              <h2 className="flex items-center gap-2 font-display text-3xl"><MonitorPlay className="text-tomato" /> Watch it made</h2>
              <div className="mt-4 aspect-video overflow-hidden rounded-3xl bg-espresso">
                <iframe title={`${r.name} video`} src={`https://www.youtube-nocookie.com/embed/${yt}`} className="h-full w-full" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />
              </div>
            </div>
          )}

          <div className="no-print mt-10 rounded-3xl bg-flour p-6">
            <Field as="textarea" label="My notes" placeholder="Less chilli next time, great with rice…" value={state.notes[r.id] || ""} onChange={(e) => dispatch({ type: "note", id: r.id, text: e.target.value })} hint="Saved automatically on this device." />
            <Button variant="outline" className="mt-4" onClick={finish}><Flame size={16} /> I cooked this{cooked ? ` (${cooked.count})` : ""}</Button>
          </div>
        </div>
      </div>

      {(similar.data || []).filter((x) => x.id !== r.id).length > 0 && (
        <section className="no-print container-x mt-16">
          <h2 className="font-display text-4xl">More {r.category.toLowerCase()}</h2>
          <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
            {similar.loading ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />) : similar.data.filter((x) => x.id !== r.id).slice(0, 4).map((x) => <RecipeCard key={x.id} recipe={{ ...x, category: r.category }} />)}
          </div>
        </section>
      )}

      <AddToPlan recipe={r} open={plan} onClose={() => setPlan(false)} />
      <AnimatePresence>{cooking && <CookMode recipe={r} steps={steps} factor={factor} onClose={() => setCooking(false)} startTimer={start} onFinish={finish} />}</AnimatePresence>
      <TimerDock timers={timers} toggle={toggle} remove={remove} />
    </article>
  );
}
