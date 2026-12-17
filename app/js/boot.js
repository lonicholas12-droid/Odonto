// Repaso: arranque.
//  1. Si este dispositivo no está en ninguna clase → bienvenida (RPUI.onboarding).
//  2. Carga el contenido guardado en el dispositivo (funciona sin conexión) y arranca la app.
//  3. En segundo plano: comprueba perfil y contenido nuevo; si hay cambios, ofrece actualizar.
// Modo demo (solo en local, ?demo): lee content/ del disco, sin Supabase ni sincronización.
(async () => {
  if ("serviceWorker" in navigator && location.protocol !== "file:" && !/[?&]nosw\b/.test(location.search)) {
    navigator.serviceWorker.register("sw.js").catch(e => console.warn("sw", e));
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading || !navigator.serviceWorker.controller) return;
      // Hay una versión nueva de la app: avisar en vez de recargar a mitad de una sesión de estudio.
      RPUI.toast(`Hay una versión nueva de Repaso. <button class="btn pri" onclick="location.reload()">Actualizar</button>`, 0);
    });
  }

  const splash = text => {
    const b = RPUI.sheet(`<div class="rp-hero"><img src="icons/icon.svg" alt="" width="64" height="64"><h2>Repaso</h2><p data-t>${text}</p><div class="rp-spin"></div></div>`, { locked: true });
    return t => { const e = b.querySelector("[data-t]"); if (e) e.textContent = t; };
  };
  const fail = (title, text, retry = true) => RPUI.sheet(`<div class="rp-hero"><img src="icons/icon.svg" alt="" width="64" height="64"><h2>${title}</h2><p>${text}</p></div>
    ${retry ? `<button class="btn pri big" onclick="location.reload()">Reintentar</button>` : ""}`, { locked: true });

  async function imgsFor(lista, bundles, urlOf) {
    const imgs = {};
    for (const a of lista) if (bundles[a.id]) imgs[a.id] = await urlOf(a.id, bundles[a.id].imagenes || []);
    return imgs;
  }
  // Los esquemas interactivos de teoría llegan dentro del paquete de cada asignatura (window.VIZ).
  async function loadViz(bundles) {
    const seen = new Set();
    for (const b of Object.values(bundles)) {
      if (!b.viz || seen.has(b.viz)) continue;
      seen.add(b.viz);
      const url = URL.createObjectURL(new Blob([b.viz], { type: "text/javascript" }));
      await new Promise(res => { const s = document.createElement("script"); s.src = url; s.onload = s.onerror = res; document.head.appendChild(s); });
      URL.revokeObjectURL(url);
    }
  }
  async function start(CONTENT) {
    if (!Object.keys(CONTENT.bundles).length) return false;
    await loadViz(CONTENT.bundles);
    RPUI.close();
    window.startRepaso(CONTENT);
    document.documentElement.classList.add("rp-ready");
    return true;
  }

  // ---------------------------------------------------------------- demo local
  if (/[?&]demo\b/.test(location.search)) {
    try {
      const lista = await (await fetch("../content/asignaturas.json")).json();
      const bundles = {};
      for (const a of lista) if (!a.vacia) bundles[a.id] = await (await fetch(`../content/${a.id}/bundle.json`)).json();
      const imgs = await imgsFor(lista, bundles, async (sid, names) => Object.fromEntries(names.map(n => [n, `../content/${sid}/img/${n}.jpg`])));
      lista.forEach(a => { if (bundles[a.id]) { a.formatoExamen = bundles[a.id].formatoExamen || (window.REPASO_DEMO_FMT || {})[a.id] || null; } });
      start({ lista, bundles, imgs });
    } catch (e) { fail("Modo demo", "No se encontró content/. Ejecuta antes scripts/export-legacy.mjs."); console.error(e); }
    return;
  }

  if (!RP.configured) return fail("Falta configurar la app", "Rellena config.js con la dirección y la clave pública de Supabase.", false);

  // ---------------------------------------------------------------- perfil
  await RP.loadMe();
  const linkTok = (location.hash.match(/vincular=([A-Za-z0-9]+)/) || [])[1];
  if (linkTok) history.replaceState(null, "", location.pathname + location.search);
  if (!RP.me) {
    await RPUI.onboarding(linkTok);
  } else if (linkTok) {
    RPUI.toast("Este dispositivo ya está vinculado. El QR es para abrirlo en el dispositivo nuevo.");
  }

  // ---------------------------------------------------------------- contenido
  const imageUrls = (sid, names) => RP.imageUrls(sid, names);
  let { lista, bundles } = await RP.localContent();
  if (!Object.keys(bundles).length) {
    // primera vez en este dispositivo: hace falta descargar el contenido de la clase
    if (!RP.online()) return fail("Sin conexión", "Para descargar el contenido de tu clase hace falta internet una sola vez. Después funciona sin conexión.");
    const set = splash("Descargando el contenido de tu clase…");
    try { await RP.refreshContent(set); }
    catch (e) { return fail("No se pudo descargar", e.message); }
    ({ lista, bundles } = await RP.localContent());
    if (!Object.keys(bundles).length) return fail("Tu clase aún no tiene asignaturas", RP.me && RP.me.rol === "admin" ? "Entra en Administrar para importar la primera." : "Cuando alguien que administra la clase añada una, aparecerá aquí.", false);
  }
  start({ lista, bundles, imgs: await imgsFor(lista, bundles, imageUrls) });

  // ---------------------------------------------------------------- en segundo plano
  let offered = false;
  RP.on((type, detail) => {
    if (type === "content" && !offered) {
      offered = true;
      RPUI.toast(`Hay contenido nuevo de tu clase. <button class="btn pri" onclick="location.reload()">Actualizar</button>`, 0);
    }
    if (type === "me" && detail === null) {
      // este dispositivo se ha desvinculado desde otro sitio
      RP.forgetDevice().then(() => location.reload());
    }
  });
  const refresh = async () => {
    if (!RP.online()) return;
    await RP.refreshMe();
    try { await RP.refreshContent(); } catch (e) { console.warn("contenido", e); }
  };
  refresh();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
})();
