// Rellena la lista de archivos de app/sw.js y su VERSION (hash del contenido).
// Ejecutar antes de publicar: node scripts/stamp-sw.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative } from "node:path";

const APP = new URL("../app/", import.meta.url).pathname;
const skip = new Set(["sw.js", "config.example.js"]);
const files = [];
(function walk(d) {
  for (const n of readdirSync(d).sort()) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (!skip.has(n) && !n.startsWith(".")) files.push(relative(APP, p));
  }
})(APP);
const h = createHash("sha256");
for (const f of files) h.update(f).update(readFileSync(join(APP, f)));
const version = h.digest("hex").slice(0, 10);
const shell = ["./", ...files.filter(f => f !== "index.html")];
let sw = readFileSync(join(APP, "sw.js"), "utf8");
sw = sw.replace(/const VERSION = .*;/, `const VERSION = ${JSON.stringify(version)};`)
       .replace(/const SHELL = [\s\S]*?;\n/, `const SHELL = ${JSON.stringify(shell, null, 0)};\n`);
writeFileSync(join(APP, "sw.js"), sw);
console.log(`sw.js: versión ${version}, ${shell.length} archivos`);
