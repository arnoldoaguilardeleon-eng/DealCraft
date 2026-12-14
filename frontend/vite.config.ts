import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo, /api se reenvía al backend: el navegador ve un solo origen (sin CORS).
    proxy: { "/api": "http://localhost:3001" },
  },
});
