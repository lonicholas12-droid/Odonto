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

// Configuración que en el artefacto estaba escrita dentro de index.html
const SUBJECTS = {
  orto: {
    files: ["fc.js", "data.js"], FC: "FC", BANCO: "BANCO", TEMAS: "TEMAS",
    nombre: "Ortodoncia 4", corto: "Orto 4", color: "orto",
    examen: { fecha: "2026-12-22", hora: "8:00–9:45", provisional: false },
    inicio: "2026-12-06", imgDir: "img", teoDir: "teoria", legacyKey: "orto4-srs-v1",
    hot: { urg: 1, atm: 1, dap: 1, age: 1, rec: 1 },
    TN: { cir: "Cirugía ortognática", atm: "ATM", urg: "Urgencias", per: "Perio-orto", dap: "DAPs", int: "Interdisciplinar y anclaje", age: "Agenesias e implantes", rec: "Recidiva y retención", iat: "Iatrogenia" },
    teo: [["c1","cir","Cirugía ortognática y diagnóstico","Camuflaje o cirugía, descompensar, férulas"],["c2","int","Ortodoncia en adultos y preprotésica","Objetivos realistas, enderezar molares, extrusión"],["c3","atm","ATM y ortodoncia","La ecuación del TTM, desviación vs deflexión, 2·4·5"],["c4","per","Perio-orto","Cuándo empezar, papila, recesiones de Miller"],["c5","int","Hueso, anclaje esquelético y corticotomías","Microtornillos, RAP, hueso tras la extracción"],["c6","age","Agenesias de laterales","Abrir o cerrar, implante en crecimiento"],["c7","dap","Alteraciones del desarrollo (DAPs)","Qué buscar a cada edad, anquilosis, canino"],["c8","urg","Urgencias en ortodoncia","Inmediata o mediata, ingestión y aspiración"],["c9","iat","Iatrogenia","Mancha blanca, reabsorción radicular, IPR"],["c10","rec","Recidiva y retención","Fibras, retenedores, cuándo acaba el crecimiento"],["apA","","Artículos y números clave","Para la última semana"]],
    pod: { c1: [["c1","Límites entre camuflaje y cirugía ortognática","22:15"]], c2: [["c2","Ortodoncia en adultos y biomecánica preprotésica","21:28","Larga"],["c2b","Claves de la ortodoncia en adultos","14:06","Corta"]], c3: [["c3","Claves diagnósticas de los trastornos temporomandibulares","25:07","Larga"],["c3b","Claves de la ATM en Ortodoncia","14:53","Corta"]], c6: [["c6","Tratamiento de la agenesia de incisivos laterales","16:39"]], c7: [["c7","Alteraciones del desarrollo dentario","26:54"]], c8: [["c8","Urgencias y emergencias en ortodoncia","24:45"]], c9: [["c9","Claves sobre iatrogenia en ortodoncia","16:06"]], c10: [["c10","Claves de retención y recidiva ortodóncica","13:17"]] },
    src: "fichas de las síntesis de Notion y preguntas tipo test del examen interactivo (exámenes 2019-24 con sus fotos y radiografías reales, más preguntas nuevas de los apuntes, Chiara y los artículos)",
  },
  odp: {
    files: ["odp/fc.js", "odp/data.js", "odp/extra.js"], FC: "ODP_FC", BANCO: "ODP_BANCO", TEMAS: "ODP_TEMAS",
    nombre: "Odontopediatría 4", corto: "ODP 4", color: "odp",
    examen: { fecha: "2027-01-15", hora: "8:00–9:45", provisional: true },
    inicio: "2026-12-06", imgDir: "odp/img", teoDir: "odp/teoria", legacyKey: "odp4-srs-v1",
    hot: { rno: 1, far: 1 },
    teo: [["o1","far","Farmacología y anestesia","Dosis en ml, carpules, ¿antibiótico sí o no?"],["o2","pul","Tratamientos pulpares","Pulpotomía o pulpectomía, sangrado, materiales"],["o3","opg","OPG y mantenedores","Edad dental, agenesias, qué mantenedor"],["o4","tra","Traumatismos en dentición temporal","Luxaciones, intrusión, fractura radicular"],["o5","rno","Rehabilitación neuro-oclusal (RNO)","AFMP, leyes de Planas, pistas directas"]],
    pod: {},
    src: "fichas de los apuntes de Notion y Chiara y preguntas tipo test del examen de Odontopediatría (exámenes 2015-23 con sus fotos, periapicales y OPG reales, más preguntas nuevas de los apuntes)",
  },
};

const read = p => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
fs.mkdirSync(OUT, { recursive: true });
const index = [];

for (const [id, S] of Object.entries(SUBJECTS)) {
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
  fs.writeFileSync(path.join(dir, "bundle.json"), JSON.stringify(bundle));
  const nq = banco.filter(q => q.c !== "dud").length;
  console.log(`${id}: ${fc.length} fichas, ${nq} preguntas (+${banco.length - nq} sin respuesta fiable), ${Object.keys(teoria).length} temas de teoría, ${bundle.imagenes.length} imágenes` + (missing.length ? `, FALTAN: ${missing.join(", ")}` : ""));
  index.push({ id, nombre: S.nombre, corto: S.corto, color: S.color, examen: S.examen });
}

// Próximamente (sin contenido todavía)
index.push({ id: "legal", nombre: "Odontología Legal y Forense", corto: "Legal y Forense", color: "legal", examen: { fecha: "2027-01-07", hora: "18:00–20:00", provisional: false }, vacia: true });
index.push({ id: "gero", nombre: "Gerodontología", corto: "Gero", color: "gero", examen: { fecha: "2027-01-11", hora: "15:00–17:00", provisional: false }, vacia: true });
fs.writeFileSync(path.join(OUT, "asignaturas.json"), JSON.stringify(index, null, 1));
console.log("Listo:", OUT);
