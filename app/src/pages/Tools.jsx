import { useState } from "react";
import { Scale, Thermometer, Repeat, Lightbulb } from "lucide-react";
import { conversions } from "../lib/kitchen";

const ovens = [[140, 275, 1], [150, 300, 2], [160, 325, 3], [180, 350, 4], [190, 375, 5], [200, 400, 6], [220, 425, 7], [230, 450, 8], [240, 475, 9]];

const swaps = [
  ["1 egg (baking)", "1 tbsp ground flax + 3 tbsp water, rested 5 min"],
  ["Buttermilk, 1 cup", "1 cup milk + 1 tbsp lemon juice, rested 10 min"],
  ["Self-raising flour, 1 cup", "1 cup plain flour + 1½ tsp baking powder + ¼ tsp salt"],
  ["Sour cream", "Greek yoghurt, same amount"],
  ["Fresh herbs, 1 tbsp", "1 tsp dried herbs"],
  ["Wine in a sauce", "Stock + a splash of vinegar"],
  ["Brown sugar, 1 cup", "1 cup white sugar + 1 tbsp molasses or honey"],
  ["Breadcrumbs", "Crushed crackers or rolled oats"],
];

const tips = [
  ["Read the whole recipe first", "Most kitchen stress comes from discovering step 6 halfway through step 3."],
  ["Mise en place", "Chop and measure everything before the pan is hot. Cook mode shows ingredients any time."],
  ["Salt in stages", "A little salt at each stage tastes better than a lot at the end."],
  ["Rest your meat", "Five to ten minutes under foil keeps the juices in the meat, not on the board."],
  ["Hot pan, then oil", "Heat the pan first, add oil, then food. Less sticking, better browning."],
  ["Taste as you go", "Acid (lemon, vinegar) often fixes a dish that tastes flat."],
];

export default function Tools() {
  const [ing, setIng] = useState("Plain flour");
  const [cups, setCups] = useState(1);
  const [grams, setGrams] = useState(conversions.ingredients["Plain flour"]);
  const [c, setC] = useState(180);
  const per = conversions.ingredients[ing];
  const fmt = (n) => Math.round(n * 100) / 100;

  return (
    <div className="container-x py-10">
      <h1 className="font-display text-5xl sm:text-6xl">Kitchen tools</h1>
      <p className="mt-2 max-w-xl text-nutmeg">Convert American cups to grams, oven temperatures between Celsius, Fahrenheit and gas marks, and find a swap when you're missing something.</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-3xl"><Scale className="text-tomato" /> Cups ↔ grams</h2>
          <label className="mt-5 block text-sm font-semibold">Ingredient
            <select value={ing} onChange={(e) => { setIng(e.target.value); setGrams(fmt(cups * conversions.ingredients[e.target.value])); }} className="mt-1.5 h-12 w-full rounded-xl border border-crust bg-white px-3">
              {Object.keys(conversions.ingredients).map((k) => <option key={k}>{k}</option>)}
            </select>
          </label>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold">Cups
              <input type="number" min="0" step="0.25" value={cups} onChange={(e) => { const v = Number(e.target.value); setCups(v); setGrams(fmt(v * per)); }} className="mt-1.5 h-14 w-full rounded-xl border border-crust bg-white px-3 font-display text-2xl" />
            </label>
            <label className="text-sm font-semibold">Grams
              <input type="number" min="0" step="5" value={grams} onChange={(e) => { const v = Number(e.target.value); setGrams(v); setCups(fmt(v / per)); }} className="mt-1.5 h-14 w-full rounded-xl border border-crust bg-white px-3 font-display text-2xl" />
            </label>
          </div>
          <p className="mt-4 rounded-xl bg-flour px-4 py-3 text-sm">1 cup = {conversions.tbspPerCup} tbsp = {conversions.tbspPerCup * conversions.tspPerTbsp} tsp ≈ 240 ml · 1 tbsp ≈ 15 ml · 1 tsp ≈ 5 ml</p>
        </section>

        <section className="card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-3xl"><Thermometer className="text-tomato" /> Oven temperature</h2>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold">°C
              <input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1.5 h-14 w-full rounded-xl border border-crust bg-white px-3 font-display text-2xl" />
            </label>
            <label className="text-sm font-semibold">°F
              <input type="number" value={Math.round((c * 9) / 5 + 32)} onChange={(e) => setC(Math.round(((Number(e.target.value) - 32) * 5) / 9))} className="mt-1.5 h-14 w-full rounded-xl border border-crust bg-white px-3 font-display text-2xl" />
            </label>
          </div>
          <p className="mt-3 text-sm text-nutmeg">Fan oven? Use about {c - 20}°C.</p>
          <table className="mt-4 w-full text-sm">
            <thead><tr className="border-b border-crust text-left text-nutmeg"><th className="py-1.5">°C</th><th>°F</th><th>Gas</th></tr></thead>
            <tbody>
              {ovens.map(([cc, f, g]) => (
                <tr key={cc} className={`border-b border-crust/60 ${Math.abs(cc - c) < 6 ? "bg-butter/40 font-bold" : ""}`}><td className="py-1.5">{cc}</td><td>{f}</td><td>{g}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-3xl"><Repeat className="text-tomato" /> Smart swaps</h2>
          <dl className="mt-4 divide-y divide-crust/60">
            {swaps.map(([a, b]) => <div key={a} className="grid gap-1 py-3 sm:grid-cols-[1fr_1.4fr]"><dt className="font-semibold">{a}</dt><dd className="text-nutmeg">{b}</dd></div>)}
          </dl>
        </section>

        <section className="card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-3xl"><Lightbulb className="text-tomato" /> Kitchen tips</h2>
          <ul className="mt-4 space-y-4">
            {tips.map(([t, d]) => <li key={t}><p className="font-semibold">{t}</p><p className="text-nutmeg">{d}</p></li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
