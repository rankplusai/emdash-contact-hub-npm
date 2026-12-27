import { defineConfig } from "tsdown";

// Two builds, not one with two entries: the server's file and the admin's
// share no chunk, so neither ever loads a part of the other.
// .mjs for the browser's file too, as package.json names it.
const one = { format: "esm", dts: true, clean: false, fixedExtension: true } as const;

export default defineConfig([
	{ ...one, entry: { index: "src/index.ts" }, clean: true },
	{ ...one, entry: { admin: "src/admin/index.tsx" }, platform: "browser" },
]);
