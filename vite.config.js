import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// BASE_PATH は GitHub Pages 用（例: /shiba-kakeibo/）。Vercel や手元では未設定なので "/" になる
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [react()],
});
