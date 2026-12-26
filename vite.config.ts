import { defineConfig } from "vite";
export default defineConfig({
  define: {
    "import.meta.env.BACKEND": JSON.stringify(
      process.env.AMPLIFY_BACKEND_URL || "",
    ),
    "import.meta.env.PUBLISHABLE": JSON.stringify(
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || "",
    ),
  },
});
