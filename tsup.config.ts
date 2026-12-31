
import { defineConfig } from "tsup";

export default defineConfig({
    entry: ["src/client/index.ts"],
    format: ["esm"],
    platform: "browser",
    target: "es2022",
    outDir: "dist/client",
    dts: true,
    splitting: false,
    clean: false
});