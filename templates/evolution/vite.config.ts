import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { KOLMO_SINGLETON_DEDUPE } from "@pinkaphant/kolmo/vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: KOLMO_SINGLETON_DEDUPE,
  },
});
