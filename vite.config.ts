import adapter from "@sveltejs/adapter-bun";
import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [
        tailwindcss(),
        sveltekit({
            // Bun.serve drops a connection after 10 idle seconds by default,
            // which cuts off slower actions (sitemap imports, screenshot
            // capture). CONNECTION_IDLE_TIMEOUT still overrides this.
            adapter: adapter({ serverOptions: { idleTimeout: 60 } }),
            preprocess: vitePreprocess(),
            paths: {
                relative: false,
            },
        }),
    ],
});
