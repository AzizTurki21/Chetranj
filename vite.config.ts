import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  base: "/",
  // Supabase's configured local auth callback uses localhost:3000.
  // Keep the dev server on that exact port so email confirmation links
  // return to a running Torcheg app instead of an unused address.
  server: {
    port: 3000,
    strictPort: true,
  },
});
