// GitHub Pages shows 404.html for unknown paths; reuse the app so deep links still load.
import { copyFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "..");
copyFileSync(resolve(root, "index.html"), resolve(root, "404.html"));
console.log("Wrote 404.html.");
