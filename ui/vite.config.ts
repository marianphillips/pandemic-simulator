import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Everything goes into one HTML file so the app needs no web server.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: { outDir: "../pandemic_simulator/web", emptyOutDir: true },
});
