import { defineConfig } from "vite";
import legacy from "@vitejs/plugin-legacy";

export default defineConfig({
  plugins: [
    legacy({
      targets: ["chrome >= 53"],
      renderLegacyChunks: true,
      modernPolyfills: false,
      additionalLegacyPolyfills: [
        "abortcontroller-polyfill/dist/abortcontroller-polyfill-only",
        "core-js/features/array/flat-map",
        "regenerator-runtime/runtime"
      ]
    })
  ],
  build: {
    cssTarget: "chrome53",
    minify: "terser"
  }
});
