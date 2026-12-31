import { copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", import.meta.url));
const dest = fileURLToPath(new URL("../public/zxing_reader.wasm", import.meta.url));
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log("copied zxing_reader.wasm to public/");
