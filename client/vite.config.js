import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api": {
          target: `http://localhost:${env.API_PORT}`,
          changeOrigin: true,
        },
        "/socket.io": {
          target: `http://localhost:${env.API_PORT}`,
          ws: true,
        },
      },
    },
  };
});
