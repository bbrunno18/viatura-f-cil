// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    // Segurança: o navegador (F12) não deve receber código-fonte original nem logs internos.
    build: { sourcemap: false },
    esbuild: {
      legalComments: "none",
      drop: ["debugger"],
      pure: ["console.log", "console.debug", "console.info", "console.trace"],
    },
  },
});
