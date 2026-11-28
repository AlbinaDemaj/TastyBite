// Removes the previous build from the repository root before a new one is written.
import { rmSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "..");
for (const entry of ["assets", "images", "index.html", "404.html", "favicon.svg"]) {
  rmSync(resolve(root, entry), { recursive: true, force: true });
}
console.log("Cleaned previous build output.");
