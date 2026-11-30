import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const target = process.env.API_TARGET || "http://localhost:5000";
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": target, "/uploads": target, "/socket.io": { target, ws: true } } },
  test: { environment: "jsdom", include: ["src/tests/**/*.test.jsx"] },
});
