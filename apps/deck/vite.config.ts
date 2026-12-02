import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: { alias: { "@web": fileURLToPath(new URL("../web/src", import.meta.url)) } },
  server: { port: 5195, proxy: { "/api": { target: "http://localhost:8790", ws: true } } }, // the room Worker (wrangler dev)
});
