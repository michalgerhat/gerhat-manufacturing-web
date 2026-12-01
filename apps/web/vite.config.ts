import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { paraglide } from "./paraglide.config.ts";

export default defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [paraglide(), nitro(), tailwindcss(), tanstackStart(), viteReact()],
});
