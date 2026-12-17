// Exporta el contenido del artefacto «Repaso» (legacy/) a un paquete JSON por asignatura (content/<id>/bundle.json)
// más sus imágenes. Los ids de tarjeta se calculan en la app con la MISMA regla que el artefacto
// (fichas: "f-"+tema+índice; preguntas: "q-"+tema+"-"+índice, contando también las "dud"),
// así el progreso exportado del artefacto encaja tarjeta por tarjeta. Por eso las listas se
// guardan completas y en su orden original: solo se puede AÑADIR al final.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const L = (...p) => path.join(ROOT, "legacy", ...p);
const OUT = path.join(ROOT, "content");

function run(files) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(L(f), "utf8"), ctx, { filename: f });
  return ctx.window;
}

// La configuración (nombres, temas, fechas) está en legacy/subjects.config.json, fuera del repo.
const SUBJECTS = JSON.parse(fs.readFileSync(L("subjects.config.json"), "utf8"));


const read = p => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
fs.mkdirSync(OUT, { recursive: true });
const index = [];

for (const [id, S] of Object.entries(SUBJECTS)) {
  if (id.startsWith("_")) continue;
  const w = run(S.files);
  const fc = w[S.FC], banco = w[S.BANCO];
  if (!Array.isArray(fc) || !Array.isArray(banco)) throw new Error(`${id}: no se encontraron las fichas o el banco`);
  const temas = S.TN || w[S.TEMAS];

  const teoria = {};
  for (const [tid] of S.teo) {
    const ix = read(L(S.teoDir, tid + ".html")), txt = read(L(S.teoDir, "txt", tid + ".html"));
    if (!ix && !txt) console.warn(`  ${id}: falta la teoría ${tid}`);
    teoria[tid] = { ix: ix || txt, txt: txt || ix };
  }

  const dir = path.join(OUT, id);
  fs.mkdirSync(path.join(dir, "img"), { recursive: true });
  const imgs = new Set(banco.filter(q => q.i).map(q => q.i));
  const missing = [];
  for (const name of imgs) {
    const src = L(S.imgDir, name + ".jpg");
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dir, "img", name + ".jpg"));
    else missing.push(name);
  }

  const bundle = {
    formato: "repaso-asignatura/1",
    id, nombre: S.nombre, corto: S.corto, color: S.color,
    examen: S.examen, inicio: S.inicio,
    // Formato real del examen: lo rellenan los administradores en la app. null = simulacro libre.
    formatoExamen: null,
    temas, hot: S.hot, teo: S.teo, pod: S.pod, src: S.src,
    legacyKey: S.legacyKey,
    fc, banco, teoria,
    imagenes: [...imgs].filter(n => !missing.includes(n)).sort(),
  };
  // Esquemas interactivos de teoría: son contenido de clase, así que viajan en el paquete
  // (Supabase, tras el código de clase) y no en el código público de la app.
  if (JSON.stringify(teoria).includes("data-viz"))
    bundle.viz = ["teoria.js", "teoria-c1.js", "teoria-ix.js"].map(f => fs.readFileSync(L(f), "utf8")).join("\n;\n");
  fs.writeFileSync(path.join(dir, "bundle.json"), JSON.stringify(bundle));
  const nq = banco.filter(q => q.c !== "dud").length;
  console.log(`${id}: ${fc.length} fichas, ${nq} preguntas (+${banco.length - nq} sin respuesta fiable), ${Object.keys(teoria).length} temas de teoría, ${bundle.imagenes.length} imágenes` + (missing.length ? `, FALTAN: ${missing.join(", ")}` : ""));
  index.push({ id, nombre: S.nombre, corto: S.corto, color: S.color, examen: S.examen });
}

for (const p of SUBJECTS._proximamente || []) index.push({ ...p, vacia: true });
fs.writeFileSync(path.join(OUT, "asignaturas.json"), JSON.stringify(index, null, 1));
console.log("Listo:", OUT);

// Un archivo por asignatura para importarlo desde la app (pantalla de administración):
// el paquete + sus imágenes en base64. Va a dist/, fuera del repo.
const DIST = path.join(ROOT, "dist");
fs.mkdirSync(DIST, { recursive: true });
for (const s of index) {
  if (s.vacia) continue;
  const dir = path.join(OUT, s.id);
  const bundle = JSON.parse(fs.readFileSync(path.join(dir, "bundle.json"), "utf8"));
  const imagenes = {};
  for (const n of bundle.imagenes) imagenes[n] = fs.readFileSync(path.join(dir, "img", n + ".jpg")).toString("base64");
  const pack = { formato: "repaso-paquete/1", asignatura: bundle, imagenes, examen: s.examen, resumen: { nombre: s.nombre, corto: s.corto, color: s.color } };
  const f = path.join(DIST, `${s.id}.repaso.json`);
  fs.writeFileSync(f, JSON.stringify(pack));
  console.log(`Paquete: dist/${s.id}.repaso.json (${(fs.statSync(f).size / 1048576).toFixed(1)} MB)`);
}
fs.writeFileSync(path.join(DIST, "proximamente.json"), JSON.stringify(index.filter(s => s.vacia)));
