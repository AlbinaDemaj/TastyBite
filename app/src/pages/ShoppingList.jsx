import { useState } from "react";
import { ShoppingBasket, Plus, Trash2, Copy, Printer, X } from "lucide-react";
import { Button, Empty } from "../components/ui";
import { useStore, useToast } from "../store/store";
import { AISLE_ORDER } from "../lib/kitchen";

export default function ShoppingList() {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [hideDone, setHideDone] = useState(false);
  const list = state.list;
  const left = list.filter((x) => !x.checked).length;
  const groups = AISLE_ORDER.map((a) => [a, list.filter((x) => x.aisle === a && (!hideDone || !x.checked))]).filter(([, l]) => l.length);

  const copy = async () => {
    const text = AISLE_ORDER.map((a) => {
      const items = list.filter((x) => x.aisle === a && !x.checked);
      return items.length ? `${a}\n${items.map((x) => `- ${x.name}${x.amount ? ` (${x.amount})` : ""}`).join("\n")}` : "";
    }).filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(`Shopping list\n\n${text}`);
      toast("List copied. Paste it into a message.");
    } catch {
      toast("Copy isn't available in this browser", "error");
    }
  };

  return (
    <div className="container-x max-w-4xl py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl sm:text-6xl">Shopping list</h1>
          <p className="mt-2 text-nutmeg">{list.length ? `${left} to buy · ${list.length - left} in the basket` : "Add ingredients from any recipe or from your meal plan."}</p>
        </div>
        {list.length > 0 && (
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={copy}><Copy size={15} /> Copy</Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer size={15} /> Print</Button>
            <Button variant="ghost" size="sm" onClick={() => dispatch({ type: "list/clearChecked" })} disabled={left === list.length}>Remove ticked</Button>
            <Button variant="ghost" size="sm" onClick={() => window.confirm("Empty the whole list?") && dispatch({ type: "list/clearAll" })}><Trash2 size={15} /> Clear</Button>
          </div>
        )}
      </div>

      <form
        className="no-print mt-8 flex flex-wrap gap-2 rounded-3xl bg-flour p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          dispatch({ type: "list/addMany", items: [{ name: name.trim(), amount: amount.trim(), recipe: "" }] });
          setName("");
          setAmount("");
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add an item, e.g. coffee" aria-label="Item" className="h-12 min-w-0 flex-[2] rounded-2xl border border-crust bg-white px-4 outline-none focus:border-tomato" />
        <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" aria-label="Amount" className="h-12 w-32 rounded-2xl border border-crust bg-white px-4 outline-none focus:border-tomato" />
        <Button type="submit" disabled={!name.trim()}><Plus size={16} /> Add</Button>
      </form>
      {list.length > 0 && (
        <label className="no-print mt-4 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="accent-[#E85D3F]" /> Hide ticked items</label>
      )}

      <div className="mt-8">
        {!list.length ? (
          <Empty icon={ShoppingBasket} title="Your list is empty" text="Open a recipe and tap “Add to list”, or build one from your meal plan." action={<Button to="/planner">Open the planner</Button>} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {groups.map(([aisle, items]) => (
              <section key={aisle} className="card break-inside-avoid p-5">
                <h2 className="flex items-center justify-between font-display text-2xl">{aisle} <span className="font-sans text-sm text-nutmeg">{items.filter((x) => !x.checked).length}</span></h2>
                <ul className="mt-3 divide-y divide-crust/60">
                  {items.map((x) => (
                    <li key={x.id} className="group flex items-center gap-3 py-2.5">
                      <input type="checkbox" checked={x.checked} onChange={() => dispatch({ type: "list/toggle", id: x.id })} aria-label={`Got ${x.name}`} className="h-5 w-5 accent-[#3F7D4E]" />
                      <span className={`flex-1 ${x.checked ? "text-nutmeg line-through" : ""}`}>
                        <span className="font-semibold">{x.name}</span>{x.amount && <span className="text-nutmeg"> · {x.amount}</span>}
                        {x.recipe && <span className="block text-xs text-nutmeg">for {x.recipe}</span>}
                      </span>
                      <button type="button" onClick={() => dispatch({ type: "list/remove", id: x.id })} className="no-print rounded-full p-1.5 text-nutmeg opacity-0 transition hover:bg-tomato/10 hover:text-tomato group-hover:opacity-100 focus:opacity-100" aria-label={`Remove ${x.name}`}><X size={15} /></button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
