import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const isGitHubPages =
  process.env.GITHUB_PAGES === "true" && !process.env.VERCEL;

export default defineConfig({
  base: isGitHubPages ? "/openConvert/" : "/",
  plugins: [react(), tailwindcss()],
  optimizeDeps: { exclude: ["@ffmpeg/ffmpeg"] },
  worker: { format: "es" },
});
