import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, X, ImagePlus, GripVertical, Save } from "lucide-react";
import { Button, Empty, Field } from "../components/ui";
import { useAsync } from "../components/Common";
import { useStore, useToast } from "../store/store";
import { api } from "../lib/api";

/** Resize an uploaded photo to at most 900px and keep it as a compact JPEG data URL. */
function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = () => reject(new Error("That image couldn't be read."));
    img.src = URL.createObjectURL(file);
  });
}

const blank = { name: "", category: "", area: "", servings: 4, minutes: 30, thumb: "", tags: "", ingredients: [{ measure: "", name: "" }, { measure: "", name: "" }, { measure: "", name: "" }], steps: ["", ""] };

export default function Create() {
  const { id } = useParams();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const navigate = useNavigate();
  const existing = id ? state.mine.find((r) => r.id === id) : null;
  const cats = useAsync(() => api.categories(), []);
  const [form, setForm] = useState(() =>
    existing ? { ...existing, tags: existing.tags.join(", "), ingredients: existing.ingredients.map((i) => ({ ...i })), steps: [...existing.steps] } : blank
  );
  const [errors, setErrors] = useState({});

  if (id && !existing) return <div className="container-x py-16"><Empty title="Recipe not found" action={<Button to="/saved">Your recipes</Button>} /></div>;

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const setIng = (i, k, v) => set("ingredients", form.ingredients.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const setStep = (i, v) => set("steps", form.steps.map((x, n) => (n === i ? v : x)));
  const moveStep = (i, d) => {
    const s = [...form.steps];
    const j = i + d;
    if (j < 0 || j >= s.length) return;
    [s[i], s[j]] = [s[j], s[i]];
    set("steps", s);
  };

  const submit = (e) => {
    e.preventDefault();
    const ingredients = form.ingredients.filter((i) => i.name.trim()).map((i) => ({ name: i.name.trim(), measure: i.measure.trim() }));
    const steps = form.steps.map((s) => s.trim()).filter(Boolean);
    const errs = {};
    if (form.name.trim().length < 3) errs.name = "Give your recipe a name.";
    if (!form.category) errs.category = "Choose a category.";
    if (ingredients.length < 2) errs.ingredients = "Add at least two ingredients.";
    if (steps.length < 1) errs.steps = "Add at least one step.";
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast("Please complete the highlighted parts", "error");
      return;
    }
    const recipe = {
      id: existing?.id || `my-${Date.now().toString(36)}`,
      name: form.name.trim(),
      category: form.category,
      area: form.area.trim(),
      servings: Number(form.servings) || 4,
      minutes: Number(form.minutes) || undefined,
      thumb: form.thumb,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      ingredients,
      steps,
      instructions: steps.join("\n"),
      youtube: "",
      createdAt: existing?.createdAt || Date.now(),
    };
    dispatch({ type: "mine/save", recipe });
    toast(existing ? "Recipe updated" : "Recipe saved to your kitchen");
    navigate(`/recipe/${recipe.id}`);
  };

  return (
    <form onSubmit={submit} noValidate className="container-x max-w-4xl py-10">
      <h1 className="font-display text-5xl sm:text-6xl">{existing ? "Edit recipe" : "Add your recipe"}</h1>
      <p className="mt-2 text-nutmeg">Family favourites work with cook mode, timers, the planner and the shopping list. They stay on this device.</p>

      <section className="card mt-8 grid gap-5 p-6 sm:grid-cols-[220px_1fr] sm:p-8">
        <label className="group relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-crust bg-flour text-nutmeg transition hover:border-tomato">
          {form.thumb ? <img src={form.thumb} alt="Recipe" className="absolute inset-0 h-full w-full object-cover" /> : <><ImagePlus size={32} /><span className="mt-2 text-sm font-semibold">Add a photo</span></>}
          <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { set("thumb", await readImage(f)); } catch (err) { toast(err.message, "error"); } }} />
          {form.thumb && <button type="button" onClick={(e) => { e.preventDefault(); set("thumb", ""); }} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow" aria-label="Remove photo"><X size={15} /></button>}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Recipe name" className="sm:col-span-2" value={form.name} onChange={(e) => set("name", e.target.value)} error={errors.name} placeholder="Grandma's flija" />
          <Field as="select" label="Category" value={form.category} onChange={(e) => set("category", e.target.value)} error={errors.category}>
            <option value="">Choose…</option>
            {(cats.data || []).map((c) => <option key={c.name}>{c.name}</option>)}
          </Field>
          <Field label="Cuisine" value={form.area} onChange={(e) => set("area", e.target.value)} placeholder="Albanian" />
          <Field label="Serves" type="number" min="1" max="24" value={form.servings} onChange={(e) => set("servings", e.target.value)} />
          <Field label="Total time (minutes)" type="number" min="5" value={form.minutes} onChange={(e) => set("minutes", e.target.value)} />
          <Field label="Tags (comma separated)" className="sm:col-span-2" value={form.tags} onChange={(e) => set("tags", e.target.value)} placeholder="Sunday, comfort food" />
        </div>
      </section>

      <section className="card mt-6 p-6 sm:p-8">
        <h2 className="font-display text-3xl">Ingredients</h2>
        {errors.ingredients && <p className="mt-2 text-sm text-tomato">{errors.ingredients}</p>}
        <div className="mt-4 space-y-2">
          {form.ingredients.map((ing, i) => (
            <div key={i} className="flex gap-2">
              <input value={ing.measure} onChange={(e) => setIng(i, "measure", e.target.value)} placeholder="200 g" aria-label={`Amount ${i + 1}`} className="h-11 w-32 rounded-xl border border-crust bg-white px-3 outline-none focus:border-tomato" />
              <input value={ing.name} onChange={(e) => setIng(i, "name", e.target.value)} placeholder="Ingredient" aria-label={`Ingredient ${i + 1}`} className="h-11 min-w-0 flex-1 rounded-xl border border-crust bg-white px-3 outline-none focus:border-tomato" />
              <button type="button" onClick={() => set("ingredients", form.ingredients.filter((_, n) => n !== i))} disabled={form.ingredients.length <= 1} className="flex h-11 w-11 items-center justify-center rounded-xl text-nutmeg hover:bg-tomato/10 hover:text-tomato disabled:opacity-30" aria-label="Remove ingredient"><X size={16} /></button>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => set("ingredients", [...form.ingredients, { measure: "", name: "" }])}><Plus size={15} /> Add ingredient</Button>
      </section>

      <section className="card mt-6 p-6 sm:p-8">
        <h2 className="font-display text-3xl">Method</h2>
        <p className="mt-1 text-sm text-nutmeg">Mention times like “bake for 25 minutes” and cook mode will offer a timer.</p>
        {errors.steps && <p className="mt-2 text-sm text-tomato">{errors.steps}</p>}
        <ol className="mt-4 space-y-3">
          {form.steps.map((s, i) => (
            <li key={i} className="flex gap-2">
              <div className="flex flex-col items-center gap-1 pt-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-tomato/10 text-sm font-bold text-tomato">{i + 1}</span>
                <button type="button" onClick={() => moveStep(i, -1)} disabled={i === 0} className="text-nutmeg disabled:opacity-20" aria-label="Move step up"><GripVertical size={14} /></button>
              </div>
              <textarea value={s} onChange={(e) => setStep(i, e.target.value)} placeholder="Describe this step…" aria-label={`Step ${i + 1}`} rows={2} className="min-h-[72px] flex-1 rounded-xl border border-crust bg-white p-3 outline-none focus:border-tomato" />
              <button type="button" onClick={() => set("steps", form.steps.filter((_, n) => n !== i))} disabled={form.steps.length <= 1} className="flex h-11 w-11 items-center justify-center rounded-xl text-nutmeg hover:bg-tomato/10 hover:text-tomato disabled:opacity-30" aria-label="Remove step"><X size={16} /></button>
            </li>
          ))}
        </ol>
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => set("steps", [...form.steps, ""])}><Plus size={15} /> Add step</Button>
      </section>

      <div className="mt-8 flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
        <Button type="submit" size="lg"><Save size={18} /> {existing ? "Save changes" : "Save recipe"}</Button>
      </div>
    </form>
  );
}
