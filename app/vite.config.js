import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves the repository root of `main`, so the production build is
// written one level up (next to this app/ folder). `./` keeps every asset path
// relative, which works under /RESTAUR/ and locally alike.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    outDir: "..",
    emptyOutDir: false,
    assetsDir: "assets",
    chunkSizeWarningLimit: 700,
  },
});
