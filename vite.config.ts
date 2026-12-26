import { defineConfig, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";

const backend = process.env.AMPLIFY_BACKEND_URL || "";
const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || "";

/**
 * Limits what a built page may load and which server it may talk to. Amplify
 * has no setting for response headers, so the policy travels in the page.
 * Mantine and React Aria write style elements, which need 'unsafe-inline'.
 */
function contentSecurityPolicy(): Plugin {
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src 'self' ${backend && new URL(backend).origin}`.trim(),
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: policy },
        injectTo: "head-prepend",
      },
    ],
  };
}

export default defineConfig({
  plugins: [tailwindcss(), contentSecurityPolicy()],
  // Amplify's build machine allows 1,024 open files; Rollup reads up to 1,000 at once.
  build: { rollupOptions: { maxParallelFileOps: 64 } },
  define: {
    "import.meta.env.BACKEND": JSON.stringify(backend),
    "import.meta.env.PUBLISHABLE": JSON.stringify(publishableKey),
  },
});
