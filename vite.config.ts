import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [tailwindcss()],
  // Amplify's build machine allows 1,024 open files; Rollup reads up to 1,000 at once.
  build: { rollupOptions: { maxParallelFileOps: 64 } },
  define: {
    "import.meta.env.BACKEND": JSON.stringify(
      process.env.AMPLIFY_BACKEND_URL || "",
    ),
    "import.meta.env.PUBLISHABLE": JSON.stringify(
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || "",
    ),
  },
});
