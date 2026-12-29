import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    server: {
      proxy: {
        "^/api": {
          target: "https://api.aaryam.app",
          changeOrigin: true,
          secure: true,
        },
      },
    },
  },

  tanstackStart: {
    server: {
      entry: "server",
    },
  },
});