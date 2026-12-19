
import { defineConfig } from "vite";
import { resolve } from "path";
import { fileURLToPath } from "url";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
    root: resolve(rootDir, "src"),
    publicDir: resolve(rootDir, "public"),

    build: {
        outDir: resolve(rootDir, "dist"),
        emptyOutDir: true,

        rollupOptions: {
            input: {
                popup: resolve(rootDir, "src/popup/popup.html"),
                reader: resolve(rootDir, "src/reader/reader.html")
            }
        }
    }
});
