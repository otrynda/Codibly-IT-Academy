import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (command === "build" && mode === "production" && !env.VITE_API_URL) {
    throw new Error("VITE_API_URL must be set for a production build (see frontend/.env.example).");
  }

  return {
    plugins: [react()],
    resolve: { dedupe: ["react", "react-dom"] },
  };
});
