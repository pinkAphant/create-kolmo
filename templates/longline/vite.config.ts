import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// One copy of each of these in the bundle: react-three-fiber, react-three-rapier and Kolmo's water hooks all talk to the
// same three, the same Rapier world and the same React.
export default defineConfig({
    plugins: [react()],
    resolve: {
        dedupe: ["react", "react-dom", "three", "@react-three/fiber", "@react-three/rapier", "@dimforge/rapier3d-compat", "@pinkaphant/ecctrl"],
    },
    optimizeDeps: {
        exclude: ["@dimforge/rapier3d-compat"],
    },
    build: {
        chunkSizeWarningLimit: 2600,
        rolldownOptions: {
            output: {
                codeSplitting: {
                    groups: [
                        { name: "three", test: /node_modules[\\/]three/ },
                        { name: "rapier", test: /node_modules[\\/](@dimforge[\\/]rapier3d-compat|@react-three[\\/]rapier)/ },
                        { name: "r3f", test: /node_modules[\\/]@react-three[\\/]fiber/ },
                    ],
                },
            },
        },
    },
});
