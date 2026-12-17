// Repaso: pantallas nuevas de la app independiente.
//  · Bienvenida: entrar en la clase, vincular este dispositivo o crear una clase.
//  · Mis dispositivos: QR para vincular otro dispositivo, clave de recuperación, importar/exportar progreso.
//  · Administrar: miembros y roles, código de clase, fechas y formato de examen, importar asignaturas, pódcasts.
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const root = () => document.getElementById("rpui");
  let closeCb = null, cleanup = [];

  function sheet(html, { onClose, wide, locked } = {}) {
    const el = root();
    cleanup.forEach(f => f()); cleanup = [];
    el.innerHTML = `<div class="rp-back"></div><div class="rp-sheet${wide ? " wide" : ""}" role="dialog" aria-modal="true">
      ${locked ? "" : `<button class="rp-x" data-close aria-label="Cerrar">✕</button>`}<div class="rp-body">${html}</div></div>`;
    el.hidden = false;
    document.body.classList.add("rp-open");
    closeCb = onClose || null;
    if (!locked) {
      el.querySelector("[data-close]").onclick = close;
      el.querySelector(".rp-back").onclick = close;
    }
    const f = el.querySelector("input,button:not(.rp-x)");
    f && setTimeout(() => f.focus({ preventScroll: true }), 50);
    return el.querySelector(".rp-body");
  }
  function close() {
    cleanup.forEach(f => f()); cleanup = [];
    const el = root(); el.hidden = true; el.innerHTML = "";
    document.body.classList.remove("rp-open");
    const cb = closeCb; closeCb = null; cb && cb();
  }
  const isOpen = () => !root().hidden;
  addEventListener("keydown", e => { if (e.key === "Escape" && isOpen() && root().querySelector("[data-close]")) close(); });

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = label || "Un momento…"; }
    else { btn.disabled = false; if (btn.dataset.l) btn.innerHTML = btn.dataset.l; }
  }
  const msg = (box, text, ok) => { const m = box.querySelector(".rp-msg"); if (m) { m.textContent = text || ""; m.className = "rp-msg" + (ok ? " ok" : text ? " ko" : ""); } };

  function download(name, text, type = "application/json") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  const readFile = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(f); });

  // ---------------------------------------------------------------- QR
  function qrSvg(text) {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }
  const linkUrl = token => location.origin + location.pathname + "#vincular=" + token;
  const tokenFrom = text => {
    const m = String(text || "").match(/vincular=([A-Za-z0-9]{6,12})/);
    return (m ? m[1] : String(text || "").replace(/[^A-Za-z0-9]/g, "")).toUpperCase();
  };

  let jsqrLoading = null;
  const loadJsQR = () => window.jsQR ? Promise.resolve() : (jsqrLoading || (jsqrLoading = new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "vendor/jsQR.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  })));

  // Abre la cámara y devuelve el texto del primer QR que vea (o null si se cancela).
  async function scanQR(container) {
    await loadJsQR();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }); }
    catch (e) { throw new Error("No se pudo abrir la cámara. Escribe el código que aparece debajo del QR."); }
    container.innerHTML = `<div class="rp-cam"><video playsinline muted></video><i></i></div><button class="btn" data-stop>Cancelar</button>`;
    const v = container.querySelector("video"); v.srcObject = stream; await v.play();
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
    let stop = false;
    const end = () => { stop = true; stream.getTracks().forEach(t => t.stop()); container.innerHTML = ""; };
    cleanup.push(end);
    return new Promise(res => {
      container.querySelector("[data-stop]").onclick = () => { end(); res(null); };
      const tick = () => {
        if (stop) return;
        if (v.readyState >= 2) {
          const w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth);
          c.width = w; c.height = h; g.drawImage(v, 0, 0, w, h);
          const r = jsQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
          if (r && r.data) { end(); res(r.data); return; }
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
  }

  // ---------------------------------------------------------------- bienvenida
  function onboarding(prefillToken) {
    return new Promise(resolve => {
      const done = () => { close(); resolve(); };
      const home = () => {
        const b = sheet(`<div class="rp-hero"><img src="icons/icon.svg" alt="" width="64" height="64"><h2>Repaso</h2>
          <p>Fichas, preguntas tipo test y simulacros para estudiar con tu clase, también sin conexión.</p></div>
          <div class="rp-col">
            <button class="btn pri big" data-go="join">Entrar en mi clase</button>
            <button class="btn big" data-go="link">Ya uso Repaso en otro dispositivo</button>
            <button class="rp-link" data-go="create">Crear una clase nueva</button>
          </div>`, { locked: true });
        b.querySelectorAll("[data-go]").forEach(x => x.onclick = () => ({ join, link, create })[x.dataset.go]());
      };
      const back = `<button class="rp-link rp-backbtn" data-back>← Volver</button>`;
      const join = () => {
        const b = sheet(`${back}<h2>Entrar en mi clase</h2>
          <label class="rp-f">Código de clase<input name="code" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Te lo pasa quien administra la clase"></label>
          <label class="rp-f">Tu nombre <small>(opcional, solo para el saludo y para los administradores)</small><input name="name" autocomplete="given-name" maxlength="40"></label>
          <p class="rp-msg"></p><button class="btn pri big" data-ok>Entrar</button>
          <p class="hint">Tu progreso es privado: nadie de la clase lo ve.</p>`, { locked: true });
        b.querySelector("[data-back]").onclick = home;
        const go = async () => {
          const code = b.querySelector("[name=code]").value.trim(), name = b.querySelector("[name=name]").value.trim();
          if (!code) return msg(b, "Escribe el código de clase.");
          const btn = b.querySelector("[data-ok]"); busy(btn, true, "Entrando…"); msg(b, "");
          try {
            const r = await RP.rpc("unirse_clase", { p_codigo: code, p_nombre: name });
            if (!r) throw new Error("Ese código de clase no es correcto. Revísalo con quien administra la clase.");
            await RP.refreshMe(); saveKeyStep(done, true);
          } catch (e) { busy(btn, false); msg(b, e.message); }
        };
        b.querySelector("[data-ok]").onclick = go;
        b.querySelectorAll("input").forEach(i => i.onkeydown = e => e.key === "Enter" && go());
      };
      const link = (pre) => {
        const b = sheet(`${back}<h2>Vincular este dispositivo</h2>
          <p>En el dispositivo donde ya usas Repaso, abre <b>☰ → Mis dispositivos → Vincular otro dispositivo</b>. Saldrá un QR y un código.</p>
          <div class="rp-col"><button class="btn pri big" data-scan>📷 Escanear el QR</button></div><div data-cam></div>
          <label class="rp-f">O escribe el código de 8 letras<input name="tok" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" value="${esc(pre || "")}"></label>
          <p class="rp-msg"></p><button class="btn big" data-ok>Vincular</button>
          <details class="rp-det"><summary>¿Has perdido tus dispositivos? Usa tu clave de recuperación</summary>
            <label class="rp-f">Clave de recuperación<input name="key" autocomplete="off" spellcheck="false"></label>
            <button class="btn" data-rec>Recuperar mi progreso</button></details>`, { locked: true });
        b.querySelector("[data-back]").onclick = home;
        const go = async (tok) => {
          tok = tokenFrom(tok || b.querySelector("[name=tok]").value);
          if (tok.length < 6) return msg(b, "Escribe el código que aparece debajo del QR.");
          const btn = b.querySelector("[data-ok]"); busy(btn, true, "Vinculando…"); msg(b, "");
          try {
            const r = await RP.rpc("vincular", { p_token: tok });
            if (!r) throw new Error("Ese código ha caducado o no es correcto. Crea uno nuevo en el otro dispositivo.");
            await RP.refreshMe(); done();
          } catch (e) { busy(btn, false); msg(b, e.message); }
        };
        b.querySelector("[data-ok]").onclick = () => go();
        b.querySelector("[name=tok]").onkeydown = e => e.key === "Enter" && go();
        b.querySelector("[data-scan]").onclick = async () => {
          try { const t = await scanQR(b.querySelector("[data-cam]")); if (t) { b.querySelector("[name=tok]").value = tokenFrom(t); go(t); } }
          catch (e) { msg(b, e.message); }
        };
        b.querySelector("[data-rec]").onclick = async e => {
          const k = b.querySelector("[name=key]").value.trim(); if (!k) return;
          busy(e.target, true);
          try { const r = await RP.rpc("recuperar", { p_clave: k }); if (!r) throw new Error("Esa clave de recuperación no es correcta."); await RP.refreshMe(); done(); }
          catch (er) { busy(e.target, false); msg(b, er.message); }
        };
        if (pre) go(pre);
      };
      const create = () => {
        const b = sheet(`${back}<h2>Crear una clase</h2>
          <p>Solo una persona crea la clase y queda como administradora. Las demás entran con el código.</p>
          <label class="rp-f">Nombre de la clase<input name="cn" maxlength="60" placeholder="5º Odontología"></label>
          <label class="rp-f">Código de clase <small>(mínimo 8 caracteres; mejor tres palabras, p. ej. «muela-sonrisa-2027»)</small><input name="code" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
          <label class="rp-f">Tu nombre<input name="name" maxlength="40"></label>
          <p class="rp-msg"></p><button class="btn pri big" data-ok>Crear la clase</button>`, { locked: true });
        b.querySelector("[data-back]").onclick = home;
        b.querySelector("[data-ok]").onclick = async e => {
          const v = n => b.querySelector(`[name=${n}]`).value.trim();
          if (!v("cn")) return msg(b, "Ponle un nombre a la clase.");
          if (v("code").length < 8) return msg(b, "El código debe tener al menos 8 caracteres.");
          busy(e.target, true, "Creando…");
          try { await RP.rpc("crear_clase", { p_nombre: v("cn"), p_codigo: v("code"), p_mi_nombre: v("name") }); await RP.refreshMe(); saveKeyStep(done, true); }
          catch (er) { busy(e.target, false); msg(b, er.message); }
        };
      };
      if (!RP.online()) {
        sheet(`<div class="rp-hero"><img src="icons/icon.svg" alt="" width="64" height="64"><h2>Repaso</h2><p>Para empezar hace falta conexión a internet una sola vez. Después funciona sin conexión.</p></div>
          <button class="btn pri big" onclick="location.reload()">Reintentar</button>`, { locked: true });
        addEventListener("online", () => location.reload(), { once: true });
        return;
      }
      if (prefillToken) link(prefillToken); else home();
    });
  }

  // Paso «guarda tu clave de recuperación» (tras entrar, y desde Mis dispositivos).
  function saveKeyStep(next, firstTime) {
    const b = sheet(`<h2>${firstTime ? "Una cosa más: tu clave de recuperación" : "Clave de recuperación"}</h2>
      <p>Si pierdes o cambias <b>todos</b> tus dispositivos, esta clave recupera tu progreso. Guárdala en un sitio seguro (en tus notas, en una foto…). No la compartas: da acceso a tu progreso.</p>
      <div class="rp-key" data-key>…</div>
      <div class="rp-row"><button class="btn" data-copy>Copiar</button><button class="btn" data-dl>Descargar</button></div>
      <p class="rp-msg"></p>
      <button class="btn pri big" data-next>${firstTime ? "Ya la he guardado" : "Hecho"}</button>
      ${firstTime ? `<button class="rp-link" data-skip>Ahora no</button>` : ""}
      ${firstTime ? "" : `<p class="hint">Generar una clave nueva anula la anterior.</p>`}`, { locked: firstTime, onClose: firstTime ? null : next });
    let key = "";
    RP.rpc("nueva_clave_recuperacion").then(k => { key = k; b.querySelector("[data-key]").textContent = k.replace(/(.{4})/g, "$1 ").trim(); RP.refreshMe(); })
      .catch(e => msg(b, e.message));
    b.querySelector("[data-copy]").onclick = async () => { try { await navigator.clipboard.writeText(key); msg(b, "Copiada.", true); } catch (e) { msg(b, "No se pudo copiar: selecciónala a mano."); } };
    b.querySelector("[data-dl]").onclick = () => download("repaso-clave-recuperacion.txt", `Clave de recuperación de Repaso\n\n${key}\n\nÚsala en «Ya uso Repaso en otro dispositivo → clave de recuperación».\nNo la compartas: da acceso a tu progreso.\n`, "text/plain");
    b.querySelector("[data-next]").onclick = () => firstTime ? next() : close();
    const s = b.querySelector("[data-skip]"); if (s) s.onclick = next;
  }

  // ---------------------------------------------------------------- mis dispositivos
  function devices() {
    const me = RP.me || {}, st = RP.status();
    const b = sheet(`<h2>Mis dispositivos</h2>
      <div class="rp-card"><b>${st.online ? (st.pending ? "Sincronizando…" : "✓ Sincronizado") : "Sin conexión"}</b>
        <span>${st.online ? (st.at ? "Última sincronización: " + new Date(st.at).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "") : "Tu progreso se guarda aquí y se enviará al volver internet."}</span>
        <span>${me.dispositivos ? `Tienes ${me.dispositivos} dispositivo${me.dispositivos == 1 ? "" : "s"} vinculado${me.dispositivos == 1 ? "" : "s"}.` : ""} Clase: ${esc(me.clase_nombre || "")}</span></div>
      <h3 class="sh">Vincular otro dispositivo</h3>
      <p>Abre Repaso en el otro dispositivo, elige «Ya uso Repaso en otro dispositivo» y escanea este QR.</p>
      <button class="btn pri" data-qr>Mostrar el QR</button><div data-qrbox></div>
      <h3 class="sh">Clave de recuperación</h3>
      <p>${me.tiene_clave ? "Ya tienes una clave. Si la has perdido, genera otra (la anterior dejará de servir)." : "Aún no tienes clave: genera una por si pierdes todos tus dispositivos."}</p>
      <button class="btn" data-key>${me.tiene_clave ? "Generar una clave nueva" : "Generar mi clave"}</button>
      <h3 class="sh">Tu nombre</h3>
      <div class="rp-row"><input class="rp-in" name="name" value="${esc(me.nombre || "")}" maxlength="40" placeholder="Opcional"><button class="btn" data-name>Guardar</button></div>
      <h3 class="sh">Copia de seguridad</h3>
      <p>Traer el progreso del Repaso antiguo (el de Claude): allí, en <b>Progreso</b>, pulsa «Exportar mi progreso» y elige aquí el archivo.</p>
      <div class="rp-row"><label class="btn">Importar progreso<input type="file" accept=".json,application/json" data-imp hidden></label><button class="btn" data-exp>Exportar mi progreso</button></div>
      <p class="rp-msg"></p>
      <h3 class="sh">Este dispositivo</h3>
      <button class="btn g0" data-out>Salir de la clase en este dispositivo</button>
      <p class="hint">Tu progreso no se borra: sigue en tus otros dispositivos y en tu clave de recuperación.</p>`);
    b.querySelector("[data-qr]").onclick = async e => {
      const box = b.querySelector("[data-qrbox]"); busy(e.target, true, "Creando…");
      try {
        const tok = await RP.rpc("crear_emparejamiento");
        let left = 600;
        box.innerHTML = `<div class="rp-qr">${qrSvg(linkUrl(tok))}<div class="rp-tok">${tok.slice(0, 4)} ${tok.slice(4)}</div><small data-left></small></div>`;
        const t = setInterval(() => { left--; const l = box.querySelector("[data-left]"); if (!l) return clearInterval(t); l.textContent = left > 0 ? `Caduca en ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · sirve una sola vez` : "Ha caducado: crea otro."; if (left <= 0) clearInterval(t); }, 1000);
        cleanup.push(() => clearInterval(t));
        const poll = setInterval(async () => { const before = (RP.me || {}).dispositivos; const m = await RP.refreshMe(); if (m && m.dispositivos > before) { clearInterval(poll); box.innerHTML = `<p class="rp-msg ok">✓ Dispositivo vinculado.</p>`; } }, 4000);
        cleanup.push(() => clearInterval(poll));
      } catch (er) { msg(b, er.message); }
      busy(e.target, false);
    };
    b.querySelector("[data-key]").onclick = () => saveKeyStep(devices, false);
    b.querySelector("[data-name]").onclick = async e => {
      busy(e.target, true);
      try { await RP.rpc("cambiar_nombre", { p_nombre: b.querySelector("[name=name]").value.trim() }); await RP.refreshMe(); msg(b, "Nombre guardado.", true); }
      catch (er) { msg(b, er.message); }
      busy(e.target, false);
    };
    b.querySelector("[data-imp]").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const n = importProgress(JSON.parse(await readFile(f))); msg(b, `Progreso importado en ${n} asignatura${n === 1 ? "" : "s"}. Se ha fusionado con el que ya tenías.`, true); }
      catch (er) { msg(b, er.message || "Ese archivo no es una copia de progreso de Repaso."); }
      e.target.value = "";
    };
    b.querySelector("[data-exp]").onclick = () => {
      const out = { formato: "repaso-progreso/1", exportado: new Date().toISOString(), asignaturas: {} };
      for (const sid in (window.REPASO_SUBJ || {})) { const B = window.REPASO_SUBJ[sid]; try { const d = JSON.parse(localStorage.getItem(B.key)); if (d) out.asignaturas[sid] = d; } catch (e) {} }
      download(`repaso-progreso-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(out));
    };
    b.querySelector("[data-out]").onclick = async e => {
      if (!confirm("¿Salir de la clase en este dispositivo? Se borrará lo guardado aquí. Tu progreso sigue en tus otros dispositivos.")) return;
      busy(e.target, true); await RP.flush().catch(() => {}); await RP.forgetDevice();
      Object.values(window.REPASO_SUBJ || {}).forEach(B => localStorage.removeItem(B.key));
      localStorage.removeItem("repaso-outbox"); location.hash = ""; location.reload();
    };
  }

  // Acepta la copia del artefacto ({formato:"repaso-progreso/1", asignaturas:{orto:{c,log…}}})
  // o la de un solo bloque de progreso con su clave antigua ({"orto4-srs-v1": {...}}).
  function importProgress(data) {
    const subj = window.REPASO_SUBJ || {};
    let src = data && data.asignaturas;
    if (!src && data && typeof data === "object") {
      src = {};
      for (const sid in subj) if (data[subj[sid].key]) src[sid] = data[subj[sid].key];
    }
    if (!src || !Object.keys(src).length) throw new Error("Ese archivo no es una copia de progreso de Repaso.");
    let n = 0;
    for (const sid in src) {
      if (!subj[sid] || !src[sid] || typeof src[sid].c !== "object") continue;
      window.REPASO_IMPORT(sid, src[sid]); n++;
    }
    if (!n) throw new Error("No hay progreso de ninguna asignatura de esta clase en ese archivo.");
    return n;
  }

  // ---------------------------------------------------------------- administración
  async function admin() {
    if (!RP.me || RP.me.rol !== "admin") return;
    const b = sheet(`<h2>Administrar la clase</h2><p class="rp-msg"></p><div data-a>Cargando…</div>`, { wide: true });
    const A = b.querySelector("[data-a]");
    let members = [], lista = [];
    try {
      members = (await RP.rpc("miembros")) || [];
      const { data, error } = await RP.sb.from("asignaturas").select("id, orden, resumen, examen, formato_examen, tiene:datos->>formato, n:datos->banco").order("orden");
      if (error) throw new Error(error.message);
      lista = data;
    } catch (e) { A.innerHTML = ""; return msg(b, e.message); }
    const nq = r => Array.isArray(r.n) ? r.n.filter(q => q.c !== "dud").length : 0;
    A.innerHTML = `
      <h3 class="sh">Asignaturas y exámenes</h3>
      <p class="hint">El <b>formato del examen</b> hace que el simulacro sea como el real. Si lo dejas vacío, el simulacro es libre.</p>
      ${lista.map(r => {
        const f = r.formato_examen || {};
        return `<div class="rp-card rp-subj" data-sid="${esc(r.id)}"><b>${esc(r.resumen.nombre)}${r.tiene ? ` <small>· ${nq(r)} preguntas</small>` : " <small>· próximamente</small>"}</b>
          <div class="rp-grid">
            <label class="rp-f">Fecha del examen<input type="date" name="fecha" value="${esc(r.examen.fecha)}"></label>
            <label class="rp-f">Hora<input name="hora" value="${esc(r.examen.hora || "")}" placeholder="8:00–9:45"></label>
            <label class="rp-ck"><input type="checkbox" name="prov" ${r.examen.provisional ? "checked" : ""}> Fecha provisional</label>
          </div>
          ${r.tiene ? `<div class="rp-grid">
            <label class="rp-f">Nº de preguntas<input type="number" min="5" max="200" name="preguntas" value="${f.preguntas || ""}" placeholder="p. ej. 40"></label>
            <label class="rp-f">Minutos<input type="number" min="5" max="300" name="minutos" value="${f.minutos || ""}" placeholder="p. ej. 60"></label>
            <label class="rp-f">Acierto<input type="number" step="0.05" name="acierto" value="${f.acierto ?? 1}"></label>
            <label class="rp-f">Fallo<input type="number" step="0.05" name="fallo" value="${f.fallo ?? -0.2}"></label>
            <label class="rp-f">% reservado para simulacros<input type="number" min="0" max="40" name="reserva" value="${f.reserva ?? 15}"></label>
            <label class="rp-f">% con imagen<input type="number" min="0" max="100" name="img" value="${f.img ?? ""}" placeholder="auto"></label>
          </div>` : ""}
          <button class="btn" data-save>Guardar</button></div>`;
      }).join("")}
      <div class="rp-row"><label class="btn pri">Importar asignatura (.repaso.json)<input type="file" accept=".json" data-pack hidden></label>
        <button class="btn" data-soon>Añadir asignatura «próximamente»</button></div>
      <h3 class="sh">Pódcasts</h3>
      <div class="rp-row"><select class="rp-in" data-psid>${lista.filter(r => r.tiene).map(r => `<option value="${esc(r.id)}">${esc(r.resumen.corto || r.resumen.nombre)}</option>`).join("")}</select>
        <input class="rp-in" data-pid placeholder="id del pódcast (p. ej. c3b)">
        <label class="btn">Subir audio<input type="file" accept="audio/*,video/mp4" data-pod hidden></label></div>
      <p class="hint">El id del pódcast es el que aparece en el paquete de la asignatura (p. ej. c1, c2b). El audio queda solo para la clase.</p>
      <h3 class="sh">Código de clase</h3>
      <div class="rp-row"><input class="rp-in" data-code placeholder="Código nuevo (mínimo 8 caracteres)" autocomplete="off"><button class="btn" data-ccode>Cambiar</button></div>
      <p class="hint">Cámbialo si se ha filtrado. Quien ya está dentro sigue dentro; quien entre nuevo necesitará el código nuevo.</p>
      <h3 class="sh">Miembros (${members.length})</h3>
      <div class="rp-members">${members.map(m => `<div><span>${esc(m.nombre || "Sin nombre")}${m.perfil === RP.me.perfil ? " (tú)" : ""}</span><small>${m.dispositivos} disp.</small>
        <select data-role="${m.perfil}"><option value="miembro"${m.rol === "miembro" ? " selected" : ""}>Miembro</option><option value="admin"${m.rol === "admin" ? " selected" : ""}>Admin</option></select></div>`).join("")}</div>`;

    A.querySelectorAll(".rp-subj [data-save]").forEach(btn => btn.onclick = async () => {
      const c = btn.closest(".rp-subj"), sid = c.dataset.sid, v = n => { const i = c.querySelector(`[name=${n}]`); return i ? i.value.trim() : ""; };
      const examen = { fecha: v("fecha"), hora: v("hora"), provisional: c.querySelector("[name=prov]").checked };
      let formato = null;
      if (c.querySelector("[name=preguntas]") && (v("preguntas") || v("minutos"))) {
        formato = { preguntas: +v("preguntas") || null, minutos: +v("minutos") || null, acierto: v("acierto") === "" ? 1 : +v("acierto"), fallo: v("fallo") === "" ? -0.2 : +v("fallo"), reserva: v("reserva") === "" ? 15 : +v("reserva"), img: v("img") === "" ? null : +v("img") };
        if (formato.fallo > 0) formato.fallo = -formato.fallo;
      } else if (c.querySelector("[name=reserva]")) formato = v("reserva") !== "" && +v("reserva") !== 15 ? { reserva: +v("reserva") } : null;
      busy(btn, true);
      try { await RP.updateExam(sid, examen, formato); await RP.refreshContent(); msg(b, "Guardado. Lo verá toda la clase la próxima vez que abra la app.", true); }
      catch (e) { msg(b, e.message); }
      busy(btn, false);
    });
    A.querySelector("[data-pack]").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const pack = JSON.parse(await readFile(f)); await RP.importPack(pack, t => msg(b, t, true)); await RP.refreshContent(t => msg(b, t, true)); msg(b, "Asignatura importada. Recarga la app para verla.", true); }
      catch (er) { msg(b, er.message); }
      e.target.value = "";
    };
    A.querySelector("[data-soon]").onclick = async () => {
      const nombre = prompt("Nombre de la asignatura (p. ej. Gerodontología)"); if (!nombre) return;
      const fecha = prompt("Fecha del examen (AAAA-MM-DD)", ""); if (!fecha) return;
      const id = nombre.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").slice(0, 8) || "asig";
      try { await RP.addPlaceholder({ id, nombre, corto: nombre, color: id, examen: { fecha, hora: "", provisional: true } }); await RP.refreshContent(); admin(); }
      catch (er) { msg(b, er.message); }
    };
    A.querySelector("[data-pod]").onchange = async e => {
      const f = e.target.files[0], sid = A.querySelector("[data-psid]").value, pid = A.querySelector("[data-pid]").value.trim();
      if (!f) return; if (!pid) { msg(b, "Escribe el id del pódcast."); e.target.value = ""; return; }
      msg(b, "Subiendo el pódcast…", true);
      try { await RP.uploadPodcast(sid, pid, f); msg(b, "Pódcast subido.", true); } catch (er) { msg(b, er.message); }
      e.target.value = "";
    };
    A.querySelector("[data-ccode]").onclick = async e => {
      const c = A.querySelector("[data-code]").value.trim(); if (c.length < 8) return msg(b, "El código debe tener al menos 8 caracteres.");
      busy(e.target, true);
      try { await RP.rpc("cambiar_codigo_clase", { p_codigo: c }); A.querySelector("[data-code]").value = ""; msg(b, "Código cambiado. Pásaselo a quien vaya a entrar.", true); }
      catch (er) { msg(b, er.message); }
      busy(e.target, false);
    };
    A.querySelectorAll("[data-role]").forEach(s => s.onchange = async () => {
      try { await RP.rpc("poner_rol", { p_perfil: s.dataset.role, p_rol: s.value }); await RP.refreshMe(); msg(b, "Rol cambiado.", true); }
      catch (er) { msg(b, er.message); admin(); }
    });
  }

  function toast(html, ms = 6000) {
    const t = document.createElement("div"); t.className = "rp-toast"; t.innerHTML = html;
    document.body.appendChild(t); setTimeout(() => t.classList.add("on"), 20);
    const kill = () => { t.classList.remove("on"); setTimeout(() => t.remove(), 300); };
    if (ms) setTimeout(kill, ms);
    return { el: t, close: kill };
  }

  window.RPUI = {
    onboarding, open: w => (w === "admin" ? admin() : devices()), close, isOpen, toast, sheet, tokenFrom,
  };
})();
