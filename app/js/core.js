// Repaso: datos, sincronización y funcionamiento sin conexión.
// Todo lo que la app necesita para estudiar se guarda en IndexedDB en el dispositivo, así funciona
// sin internet. Supabase solo se usa para (1) traer el contenido de la clase cuando cambia y
// (2) sincronizar el progreso de la persona entre sus dispositivos.
(() => {
  const CFG = window.REPASO_CONFIG || {};
  const configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);

  // ---------------------------------------------------------------- IndexedDB mínimo
  const idb = (() => {
    let dbp;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open("repaso", 1);
      r.onupgradeneeded = () => { r.result.createObjectStore("kv"); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction("kv", mode), s = t.objectStore("kv");
        const out = fn(s);
        t.oncomplete = () => res(out && "result" in out ? out.result : undefined);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error);
      });
    };
    return {
      get: k => tx("readonly", s => s.get(k)),
      set: (k, v) => tx("readwrite", s => s.put(v, k)),
      del: k => tx("readwrite", s => s.delete(k)),
      keys: () => tx("readonly", s => s.getAllKeys()),
    };
  })();

  // ---------------------------------------------------------------- Supabase
  const sb = configured ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "repaso-auth" },
  }) : null;

  const online = () => navigator.onLine !== false;
  const listeners = new Set();
  const emit = (type, detail) => listeners.forEach(f => { try { f(type, detail); } catch (e) { console.error(e); } });

  async function session() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    if (data.session) return data.session;
    if (!online()) return null;
    const { data: d, error } = await sb.auth.signInAnonymously();
    if (error) throw error;
    return d.session;
  }

  // Llama a una función de la base de datos. Los errores llegan como Error con un mensaje legible.
  async function rpc(fn, args) {
    if (!sb) throw new Error("La app no está configurada (falta config.js).");
    if (!online()) throw new Error("Sin conexión. Conéctate a internet para esto.");
    await session();
    const { data, error } = await sb.rpc(fn, args || {});
    if (error) throw new Error(error.message || "Error del servidor");
    return data;
  }

  // ---------------------------------------------------------------- perfil
  let me = null;
  async function loadMe() {
    me = (await idb.get("me")) || null;
    return me;
  }
  async function refreshMe() {
    if (!sb || !online()) return me;
    try {
      await session();
      const y = await rpc("yo");
      me = y || null;
      if (me) await idb.set("me", me); else await idb.del("me");
      emit("me", me);
    } catch (e) { console.warn("yo()", e); }
    return me;
  }

  // ---------------------------------------------------------------- contenido de la clase
  // Clave "asig:<id>" = paquete; "img:<id>:<nombre>" = Blob; "lista" = resumen de asignaturas.
  const objectUrls = {};
  async function imageUrls(sid, names) {
    const out = objectUrls[sid] || (objectUrls[sid] = {});
    await Promise.all(names.map(async n => {
      if (out[n]) return;
      const b = await idb.get(`img:${sid}:${n}`);
      if (b) out[n] = URL.createObjectURL(b);
    }));
    return out;
  }

  async function localContent() {
    const lista = (await idb.get("lista")) || [];
    const bundles = {};
    for (const a of lista) {
      if (a.vacia) continue;
      const b = await idb.get("asig:" + a.id);
      if (b) bundles[a.id] = b;
    }
    return { lista, bundles };
  }

  // Trae de Supabase lo que haya cambiado. Devuelve true si algo cambió.
  async function refreshContent(onProgress) {
    if (!sb || !online() || !me) return false;
    const { data, error } = await sb.from("asignaturas").select("id, orden, resumen, examen, formato_examen, version, tiene:datos->>formato").order("orden");
    if (error) throw new Error(error.message);
    const prev = (await idb.get("lista")) || [];
    const prevV = Object.fromEntries(prev.map(a => [a.id, a.version]));
    let changed = JSON.stringify(prev) !== JSON.stringify(data.map(row));
    for (const r of data) {
      if (!r.tiene) continue;          // sin paquete = «próximamente»
      const has = await idb.get("asig:" + r.id);
      if (has && prevV[r.id] === r.version) continue;
      onProgress && onProgress(`Descargando ${r.resumen.corto || r.id}…`);
      const { data: d, error: e2 } = await sb.from("asignaturas").select("datos").eq("id", r.id).single();
      if (e2) throw new Error(e2.message);
      await idb.set("asig:" + r.id, d.datos);
      const names = d.datos.imagenes || [];
      let i = 0;
      for (const n of names) {
        i++;
        if (await idb.get(`img:${r.id}:${n}`) && has) continue;
        onProgress && onProgress(`Imágenes de ${r.resumen.corto || r.id}: ${i}/${names.length}`);
        const { data: blob, error: e3 } = await sb.storage.from("contenido").download(`${me.clase}/${r.id}/img/${n}.jpg`);
        if (!e3 && blob) await idb.set(`img:${r.id}:${n}`, blob);
      }
      delete objectUrls[r.id];
      changed = true;
    }
    await idb.set("lista", data.map(row));
    if (changed) emit("content");
    return changed;
  }
  function row(r) {
    return { id: r.id, orden: r.orden, ...r.resumen, examen: r.examen, formatoExamen: r.formato_examen || null, version: r.version, vacia: !r.tiene };
  }

  // ---------------------------------------------------------------- pódcasts (opcionales)
  async function podcastUrl(sid, pid, download) {
    const key = `pod:${sid}:${pid}`;
    const b = await idb.get(key);
    if (b) return URL.createObjectURL(b);
    if (!sb || !online() || !me) return null;
    const path = `${me.clase}/${sid}/pod/${pid}.mp4`;
    if (download) {
      const { data, error } = await sb.storage.from("contenido").download(path);
      if (error || !data) return null;
      await idb.set(key, data);
      return URL.createObjectURL(data);
    }
    const { data, error } = await sb.storage.from("contenido").createSignedUrl(path, 3600 * 6);
    return error ? null : data.signedUrl;
  }
  const podcastSaved = async (sid, pid) => !!(await idb.get(`pod:${sid}:${pid}`));
  const podcastForget = (sid, pid) => idb.del(`pod:${sid}:${pid}`);

  // ---------------------------------------------------------------- progreso
  // El progreso vive en localStorage (como en el artefacto, para que nada cambie al estudiar)
  // y se copia a Supabase. Si no hay conexión, se apunta en la «bandeja de salida» y se envía después.
  const outbox = new Set(JSON.parse(localStorage.getItem("repaso-outbox") || "[]"));
  const saveOutbox = () => localStorage.setItem("repaso-outbox", JSON.stringify([...outbox]));
  let getLocal = null, mergeFn = null, setLocal = null;
  function bindProgress(get, merge, set) { getLocal = get; mergeFn = merge; setLocal = set; }

  let flushing = null, timer = 0;
  function queue(sid) {
    outbox.add(sid); saveOutbox(); emit("sync", status());
    clearTimeout(timer); timer = setTimeout(flush, 1500);
  }
  async function flush() {
    if (flushing) return flushing;
    if (!sb || !online() || !me || !outbox.size) { emit("sync", status()); return; }
    flushing = (async () => {
      for (const sid of [...outbox]) {
        try {
          const local = getLocal(sid);
          if (!local) { outbox.delete(sid); continue; }
          // leer lo que haya en el servidor y fusionar antes de escribir: así dos dispositivos
          // que estudiaron sin conexión no se pisan
          const { data } = await sb.from("progreso").select("datos").eq("perfil_id", me.perfil).eq("asignatura_id", sid).maybeSingle();
          const merged = data && data.datos ? mergeFn(local, data.datos) : local;
          const { error } = await sb.from("progreso").upsert({ perfil_id: me.perfil, asignatura_id: sid, datos: merged, t: merged.t || Date.now(), actualizado: new Date().toISOString() });
          if (error) throw error;
          if (data && data.datos) setLocal(sid, merged);
          outbox.delete(sid);
        } catch (e) { console.warn("sync", sid, e); break; }
      }
      saveOutbox();
      localStorage.setItem("repaso-sync-at", String(Date.now()));
    })();
    try { await flushing; } finally { flushing = null; emit("sync", status()); }
  }
  // Al abrir: traer lo de los demás dispositivos y fusionarlo con lo local.
  async function pullAll(sids) {
    if (!sb || !online() || !me) return false;
    const { data, error } = await sb.from("progreso").select("asignatura_id, datos").eq("perfil_id", me.perfil);
    if (error) { console.warn(error); return false; }
    let changed = false;
    for (const r of data) {
      if (!sids.includes(r.asignatura_id)) continue;
      const local = getLocal(r.asignatura_id);
      const merged = local ? mergeFn(local, r.datos) : r.datos;
      if (JSON.stringify(merged) !== JSON.stringify(local)) { setLocal(r.asignatura_id, merged); changed = true; }
      if (local && JSON.stringify(merged) !== JSON.stringify(r.datos)) outbox.add(r.asignatura_id);
    }
    for (const sid of sids) if (getLocal(sid) && getLocal(sid).t && !data.find(r => r.asignatura_id === sid)) outbox.add(sid);
    saveOutbox();
    localStorage.setItem("repaso-sync-at", String(Date.now()));
    flush();
    return changed;
  }
  function status() {
    return { online: online(), configured, pending: outbox.size, at: +localStorage.getItem("repaso-sync-at") || 0, linked: !!me };
  }

  addEventListener("online", () => { emit("sync", status()); flush(); });
  addEventListener("offline", () => emit("sync", status()));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

  // ---------------------------------------------------------------- administración de contenido
  async function importPack(pack, onProgress) {
    if (!me || me.rol !== "admin") throw new Error("Solo los administradores pueden importar asignaturas.");
    if (!pack || pack.formato !== "repaso-paquete/1") throw new Error("Este archivo no es un paquete de asignatura de Repaso.");
    const a = pack.asignatura, names = Object.keys(pack.imagenes || {});
    let i = 0;
    for (const n of names) {
      i++; onProgress && onProgress(`Subiendo imágenes: ${i}/${names.length}`);
      const bin = Uint8Array.from(atob(pack.imagenes[n]), c => c.charCodeAt(0));
      const { error } = await sb.storage.from("contenido").upload(`${me.clase}/${a.id}/img/${n}.jpg`, new Blob([bin], { type: "image/jpeg" }), { upsert: true, contentType: "image/jpeg" });
      if (error) throw new Error(`Imagen ${n}: ${error.message}`);
    }
    onProgress && onProgress("Guardando la asignatura…");
    const { data: cur } = await sb.from("asignaturas").select("version, examen, formato_examen").eq("id", a.id).maybeSingle();
    const { error } = await sb.from("asignaturas").upsert({
      clase_id: me.clase, id: a.id, orden: a.orden || 0, resumen: pack.resumen,
      examen: (cur && cur.examen) || pack.examen, formato_examen: cur ? cur.formato_examen : null,
      datos: a, version: (cur ? cur.version : 0) + 1, actualizada: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
  }
  async function addPlaceholder(s) {
    const { error } = await sb.from("asignaturas").upsert({ clase_id: me.clase, id: s.id, orden: 9, resumen: { nombre: s.nombre, corto: s.corto, color: s.color }, examen: s.examen, datos: null });
    if (error) throw new Error(error.message);
  }
  async function updateExam(sid, examen, formato) {
    const { data: cur, error: e1 } = await sb.from("asignaturas").select("version").eq("id", sid).single();
    if (e1) throw new Error(e1.message);
    const { error } = await sb.from("asignaturas").update({ examen, formato_examen: formato, version: cur.version + 1, actualizada: new Date().toISOString() }).eq("id", sid);
    if (error) throw new Error(error.message);
  }
  async function uploadPodcast(sid, pid, file) {
    const { error } = await sb.storage.from("contenido").upload(`${me.clase}/${sid}/pod/${pid}.mp4`, file, { upsert: true, contentType: file.type || "audio/mp4" });
    if (error) throw new Error(error.message);
  }

  async function forgetDevice() {
    try { await rpc("desvincular"); } catch (e) { /* sin conexión: se borra igualmente en local */ }
    for (const k of await idb.keys()) await idb.del(k);
    me = null;
    if (sb) await sb.auth.signOut().catch(() => {});
  }

  window.RP = {
    configured, idb, sb, rpc, session, online,
    get me() { return me; }, loadMe, refreshMe,
    localContent, refreshContent, imageUrls,
    podcastUrl, podcastSaved, podcastForget,
    bindProgress, queue, flush, pullAll, status,
    importPack, addPlaceholder, updateExam, uploadPodcast, forgetDevice,
    on: f => { listeners.add(f); return () => listeners.delete(f); },
  };
})();
