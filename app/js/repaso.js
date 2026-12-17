window.startRepaso=function(CONTENT){
const $=s=>document.querySelector(s);
// ---------- asignaturas ----------
const EMO={orto:"🦷",odp:"🧸",legal:"⚖️",gero:"👵"};
const ICO={hoy: `<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>`, teo: `<path d="M3 5.5c2.8-1.2 5.8-1.2 9 1 3.2-2.2 6.2-2.2 9-1v13c-2.8-1.2-5.8-1.2-9 1-3.2-2.2-6.2-2.2-9-1z"/><path d="M12 6.5v13"/>`, tema: `<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>`, sim: `<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 3h5M12 3v3"/>`, prog: `<path d="M4 20h16"/><path d="M7 16.5v-4M12 16.5v-9M17 16.5v-6"/>`, met: `<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>`};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
// asignaturas «próximamente»: [nombre, icono, fecha, hora, nombre corto, color]
const SOON=CONTENT.lista.filter(a=>a.vacia).map(a=>[a.nombre,EMO[a.color]||"📘",a.examen.fecha,a.examen.hora||"",a.corto||a.nombre,a.color]);
let cur=null,SB=null,TN={},HOTT={};
const REL={ok:"Respuesta corregida por compañeros",pro:"Respuesta propuesta según los apuntes",apu:"Pregunta abierta de examen convertida en test",nue:"Pregunta nueva (no ha salido en examen)"};
const pad=n=>String(n).padStart(2,"0");
const dk=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const day0=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const diff=(a,b)=>Math.round((day0(b)-day0(a))/864e5);
const pd=s=>{const p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2])};
const MES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const fdl=d=>d.getDate()+" de "+MES[d.getMonth()];
let EXAM,TARGET,START,NOW=day0(new Date()),TK=dk(NOW),I=[],BY={},TOPICS=[],KEY="",TEO=[];
let S={c:{},log:{},rd:{},sims:[],t:0};
// ---------- asignaturas: vienen de la biblioteca de la clase (Supabase, guardada en el dispositivo) ----------
const SUBJ={};
for(const a of CONTENT.lista){if(a.vacia)continue;const B=CONTENT.bundles[a.id];if(!B)continue;
 SUBJ[a.id]={name:a.nombre,short:a.corto||a.nombre,ico:EMO[a.color]||"📘",color:a.color||a.id,exam:a.examen.fecha,hr:a.examen.hora||"",fixed:!a.examen.provisional,
  start:B.inicio||dk(add(NOW,-3)),key:B.legacyKey||("repaso-"+a.id),img:(CONTENT.imgs||{})[a.id]||{},teoria:B.teoria||{},pod:B.pod||{},fmt:a.formatoExamen||null,
  TN:B.temas||{},HOTT:B.hot||{},FC:B.fc||[],BANCO:B.banco||[],TEO:B.teo||[],src:B.src||""}}
const imgU=n=>(SB&&SB.img[n])||"";
// ---------- banco unificado y estado por asignatura ----------
// hpct: número fijo 0-99 a partir del id (FNV-1a). Las reservadas no salen al estudiar hasta verlas en un simulacro.
function hpct(x){let h=2166136261;for(let i=0;i<x.length;i++){h^=x.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)%100}
const studyList=B=>B.ALL.filter(it=>!it.res||B.S.c[it.id]);
for(const sid in SUBJ){const B=SUBJ[sid],L2=[];
 B.FC.forEach((c,i)=>L2.push({id:"f-"+c[0]+i,k:"f",t:c[0],p:c[1],q:c[2],a:c[3],tr:c[4],ex:c[5]}));
 B.BANCO.forEach((q,i)=>{if(q.c!=="dud")L2.push({id:"q-"+q.t+"-"+i,k:"q",t:q.t,p:q.f,q:q.q,o:q.o,a:q.a,x:q.x,s:q.s,c:q.c,img:q.i})});
 const rv=B.fmt&&B.fmt.reserva!=null?+B.fmt.reserva:15;L2.forEach(it=>{if(it.k==="q")it.res=hpct(sid+":"+it.id)<rv});
 B.ALL=L2;B.I=L2;B.BY={};L2.forEach(it=>B.BY[it.id]=it);
 B.S={c:{},log:{},rd:{},sims:[],t:0};try{const r=JSON.parse(localStorage.getItem(B.key));if(r&&r.c)B.S={c:r.c,log:r.log||{},rd:r.rd||{},sims:r.sims||[],t:r.t||0}}catch(e){}}
function examOf(sid){return pd(SUBJ[sid].exam)}
function useSubject(sid){if(cur&&SUBJ[cur])SUBJ[cur].S=S;
 cur=sid;SB=SUBJ[sid];SB.I=studyList(SB);TN=SB.TN;HOTT=SB.HOTT;I=SB.I;BY=SB.BY;TOPICS=Object.keys(TN);KEY=SB.key;TEO=SB.TEO;S=SB.S;
 EXAM=examOf(sid);TARGET=add(EXAM,-3);START=pd(SB.start);if(diff(START,EXAM)>20)START=add(NOW,-3)}
function save(){S.t=Date.now();SB.S=S;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}window.RP&&RP.queue(cur)}
function merge(a,b){const c=Object.assign({},a.c);for(const k in b.c||{})if(!c[k]||(b.c[k].u||0)>(c[k].u||0))c[k]=b.c[k];
 const log=Object.assign({},a.log);for(const d in b.log||{}){const x=log[d]||{},y=b.log[d];log[d]={r:Math.max(x.r||0,y.r||0),n:Math.max(x.n||0,y.n||0),ok:Math.max(x.ok||0,y.ok||0),q:Math.max(x.q||0,y.q||0)}}
 const sims=(a.sims||[]).slice(),seen=new Set(sims.map(x=>x.d));(b.sims||[]).forEach(x=>{if(x&&typeof x.d==="number"&&!seen.has(x.d)){sims.push(x);seen.add(x.d)}});sims.sort((x,y)=>x.d-y.d);
 return{c,log,rd:Object.assign({},a.rd,b.rd),sims,t:Math.max(a.t||0,b.t||0)}}
const L=()=>S.log[TK]||(S.log[TK]={r:0,n:0,ok:0,q:0});
// ---------- planificador ----------
const daysLeft=()=>diff(NOW,EXAM);
function topicAcc(t){let s=0,o=0;I.forEach(it=>{if(it.t!==t)return;const c=S.c[it.id];if(c){s+=c.s;o+=c.ok}});return s>=5?o/s:null}
function weak(t){const a=topicAcc(t);return a==null?.3:1-a}
const prio=it=>it.p+(HOTT[it.t]?1:0)+weak(it.t)*2;
function level(c){if(!c)return"new";if(c.n===0)return"ko";if(c.n>=3)return"dom";return"mid"}
function quota(){
 const l=L(),rem=I.filter(it=>!S.c[it.id]).length;
 if(!l.q){const dt=Math.max(1,diff(NOW,TARGET)+1);l.q=Math.ceil((rem+l.n)/dt);if(diff(NOW,TARGET)<0)l.q=rem+l.n}
 return Math.max(0,Math.min(rem,l.q-l.n))}
function nextIv(c,g){
 let iv;if(c.n===1)iv=g===3?3:1;else if(c.n===2)iv=g===1?2:g===2?3:5;
 else iv=g===1?Math.max(1,Math.round(c.iv*1.2)):Math.max(c.iv+1,Math.round(c.iv*c.e*(g===3?1.3:1)));
 const dl=daysLeft();return dl>=2?Math.max(1,Math.min(iv,dl-1)):1}
function preview(id,g){const c=Object.assign({e:2.5,n:0,iv:0},S.c[id]);if(g===0)return"otra vez hoy";c.n++;if(g===1)c.e=Math.max(1.3,c.e-.15);if(g===3)c.e+=.15;const v=nextIv(c,g);return v===1?"mañana":"en "+v+" días"}
function grade(id,g){
 const isNew=!S.c[id],c=S.c[id]||{e:2.5,n:0,iv:0,l:0,s:0,ok:0};
 c.s++;if(g>0)c.ok++;
 if(g===0){c.l++;c.n=0;c.iv=0;c.e=Math.max(1.3,c.e-.2);c.d=TK}
 else{c.n++;if(g===1)c.e=Math.max(1.3,c.e-.15);if(g===3)c.e+=.15;c.iv=nextIv(c,g);c.d=dk(add(NOW,c.iv))}
 c.u=Date.now();S.c[id]=c;const l=L();l.r++;if(g>0)l.ok++;if(isNew)l.n++;save()}
function interleave(list){const g={};list.forEach(it=>(g[it.t]=g[it.t]||[]).push(it));const ks=Object.keys(g),out=[];let i=0;while(out.length<list.length){const a=g[ks[i%ks.length]];if(a.length)out.push(a.shift());i++}return out}
function dueItems(){return I.filter(it=>{const c=S.c[it.id];return c&&c.d<=TK})}
function buildDaily(extra){
 const due=dueItems().sort((a,b)=>(S.c[a.id].d<S.c[b.id].d?-1:S.c[a.id].d>S.c[b.id].d?1:0)||prio(b)-prio(a));
 const nq=quota()+(extra||0);
 const nw=interleave(I.filter(it=>!S.c[it.id]).sort((a,b)=>prio(b)-prio(a)).slice(0,nq));
 const rv=interleave(due),out=[];
 while(rv.length||nw.length){if(rv.length)out.push(rv.shift());if(rv.length)out.push(rv.shift());if(nw.length)out.push(nw.shift())}
 return out}
function buildTopic(ts,n){
 const pool=I.filter(it=>ts.has(it.t));
 const sc=it=>{const c=S.c[it.id];if(!c)return 2+prio(it)/10;if(c.d<=TK)return 4;if(c.n===0)return 3.5;return 1-(c.n/10)};
 return interleave(pool.sort((a,b)=>sc(b)-sc(a)||Math.random()-.5).slice(0,n))}
// ---------- sesión ----------
let view="home",Q=[],pos=0,phase="q",pick=-1,sesOk=0,sesN=0,mode="hoy",extra=0,tsel=new Set();
function startDaily(){mode="hoy";Q=buildDaily(extra);pos=0;phase="q";sesOk=0;sesN=0}
function startTopic(){mode="tema";Q=buildTopic(tsel,20);pos=0;phase="q";sesOk=0;sesN=0}
function answer(g){const it=Q[pos];if(!it)return;grade(it.id,g);sesN++;if(g>0)sesOk++;
 if(g===0){const p=Math.min(Q.length,pos+5);Q.splice(p,0,it)}
 pos++;phase="q";pick=-1;render()}
const dots=n=>n?'<span class="hotd">'+"●".repeat(n)+(n===3?" cae casi siempre":n===2?" cae a menudo":" ha caído")+"</span>":"";
function cardHTML(it){
 const c=S.c[it.id],lv=level(c);
 const st=!c?"Nueva":lv==="ko"?"La fallaste":"Repaso";
 const left=Q.length-pos;
 let h=`<div class="pbar"><i style="width:${Q.length?pos/Q.length*100:0}%"></i></div>
 <div class="meta"><span class="tag">${TN[it.t]}</span><span>${it.k==="f"?"Ficha":it.img?"Caso con imagen":"Test"}</span>${dots(it.p)}<span class="r">${st} · quedan ${left}</span></div>`;
 if(it.k==="f"){
  h+=`<div class="q">${it.q}</div>`;
  if(phase==="q")h+=`<div class="row"><button class="btn pri" id="show">Mostrar respuesta</button></div><p class="hint">Intenta decirla en voz alta o escribirla antes de mirarla. Atajo: espacio.</p>`;
  else h+=`<div class="ans"><div class="ansk">${it.a}</div>${it.ex?`<span class="exp"><b>Para entenderlo:</b> ${it.ex}</span>`:""}${it.tr?`<span class="trap"><b>Trampa:</b> ${it.tr}</span>`:""}</div>`+grades([0,1,2,3]);
 }else{
  if(it.img)h+=`<figure data-img="${imgU(it.img)}"><img src="${imgU(it.img)}" alt="Foto o radiografía del caso"><span>Ampliar</span></figure>`;
  h+=`<div class="q">${it.q}</div><div class="opts">`+it.o.map((o,i)=>{let cl="";if(phase==="a"){if(i===it.a)cl="ok";else if(i===pick)cl="ko"}
   return`<button class="opt ${cl}" data-i="${i}" ${phase==="a"?"disabled":""}><b>${"ABCDE"[i]}</b><span>${o}</span></button>`}).join("")+"</div>";
  if(phase==="a"){const ok=pick===it.a;
   h+=`<div class="verdict ${ok?"ok":"ko"}">${ok?"Correcto":"Incorrecto: era la "+"ABCDE"[it.a]}</div>${it.x?`<span class="exp">${it.x}</span>`:""}<div class="src">${it.s||""}${it.c&&REL[it.c]?" · "+REL[it.c]:""}</div>`;
   h+=ok?grades([1,2,3]):grades([0]);
  }else h+=`<p class="hint">Teclas A-E o 1-5 para responder.</p>`;
 }
 return`<div class="card">${h}</div>`}
const GL=["Otra vez","Difícil","Bien","Fácil"],GL2=["Continuar","Acerté dudando","Bien","Fácil"];
function grades(gs){const it=Q[pos],q=it.k==="q";
 return`<div class="grades">`+gs.map(g=>`<button class="btn g${g}" data-g="${g}">${(q?GL2:GL)[g]}<small>${preview(it.id,g)}</small></button>`).join("")+`</div><p class="hint">${q?"":"¿Cómo de bien te la sabías? "}Atajos: ${gs.map(g=>(g+1)+" = "+(q?GL2:GL)[g].toLowerCase()).join(", ")}.</p>`}
function doneHTML(){
 const tom=I.filter(it=>{const c=S.c[it.id];return c&&c.d===dk(add(NOW,1))}).length;
 const pct=sesN?Math.round(sesOk/sesN*100):0,rem=I.filter(it=>!S.c[it.id]).length;
 if(mode==="tema")return`<div class="card done"><h2>Práctica terminada</h2><p>${sesN} respuestas, ${pct} % de aciertos. Lo que fallaste vuelve en tu sesión diaria.</p><div class="row"><button class="btn pri" id="more">Otras 20 de estos temas</button><button class="btn" data-go="tema">Cambiar de tema</button></div></div>`;
 return`<div class="card done"><h2>${sesN?"Sesión de hoy completada":"Hoy no te queda nada pendiente"}</h2>
 <p>${sesN?`${sesN} respuestas, ${pct} % de aciertos. `:""}Mañana te tocan unos ${tom} repasos${rem?" y nuevas":""}. ${rem?`Te quedan ${rem} sin ver.`:"Ya has visto todo el temario."}</p>
 <div class="row">${rem?`<button class="btn pri" id="ext">Adelantar 10 nuevas</button>`:""}<button class="btn" data-go="tema">Practicar un tema</button><button class="btn" data-go="sim">Hacer un simulacro con nota</button></div>
 <p class="hint">Parar aquí también es estudiar: el repaso de mañana fija mejor lo de hoy que seguir ahora.</p></div>`}


// ---------- pódcasts ----------
const podOf=id=>(SB.pod||{})[id];
function podHTML(id){const P=podOf(id);if(!P)return"";
 return`<div class="pod" data-pod="${id}"><div class="ph"><button class="pi" data-pp aria-label="Reproducir">▶</button><div class="pt"><small>🎧 Escuchar en vez de leer · pódcast</small><b>${P[0][1]}</b></div></div>
 ${P.length>1?`<div class="pv">${P.map((p,i)=>`<button data-pvi="${i}" aria-pressed="${i===0}">${p[3]||("Versión "+(i+1))} · ${p[2]}</button>`).join("")}</div>`:""}
 <div class="pr"><span data-pc>0:00</span><input type="range" min="0" max="1000" value="0" data-ps aria-label="Posición"><span data-pd>${P[0][2]}</span></div>
 <div class="sp"><span>Velocidad</span>${[1,1.25,1.5,1.75,2].map(r=>`<button data-pr="${r}">${String(r).replace(".",",")}×</button>`).join("")}<button data-pb>−15 s</button><button data-pf>+30 s</button></div>
 <button class="pdl" data-pdl></button><audio preload="none"></audio></div>`}
const fmt=t=>{t=Math.max(0,Math.floor(t||0));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=String(t%60).padStart(2,"0");return h?`${h}:${String(m).padStart(2,"0")}:${x}`:`${m}:${x}`};
function podInit(v,id){const box=v.querySelector(".pod");if(!box)return;const P=podOf(id),a=box.querySelector("audio");let k=0;window.__podA=a;
 const LS="srs-pod",st=()=>{try{return JSON.parse(localStorage.getItem(LS)||"{}")}catch(e){return{}}},save=()=>{const o=st();o[src()]=a.currentTime;o.rate=a.playbackRate;try{localStorage.setItem(LS,JSON.stringify(o))}catch(e){}};
 const src=()=>cur+"/"+P[k][0];
 const load=async()=>{const u=await RP.podcastUrl(cur,P[k][0]);if(!u){box.querySelector(".pt small").textContent=RP.online()?"Este pódcast aún no está subido":"Sin conexión: guarda el pódcast para escucharlo sin internet";return false}a.src=u;const o=st();a.playbackRate=o.rate||1;const t=o[src()];if(t)a.addEventListener("loadedmetadata",()=>{a.currentTime=t},{once:true});box.querySelector(".pt b").textContent=P[k][1];box.querySelector("[data-pd]").textContent=P[k][2];paintR();paintDl();return true};
 const dl=box.querySelector("[data-pdl]"),paintDl=async()=>{if(!dl)return;const ok=await RP.podcastSaved(cur,P[k][0]);dl.textContent=ok?"✓ Guardado sin conexión":"⬇︎ Guardar para escuchar sin conexión";dl.dataset.saved=ok?"1":""};
 if(dl)dl.onclick=async()=>{if(dl.dataset.saved){await RP.podcastForget(cur,P[k][0]);paintDl();return}dl.textContent="Descargando…";const u=await RP.podcastUrl(cur,P[k][0],true);if(!u)dl.textContent="No se pudo descargar";else paintDl()};paintDl();
 const paintR=()=>box.querySelectorAll("[data-pr]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.pr===a.playbackRate));
 const pp=box.querySelector("[data-pp]");a.onplay=()=>{pp.textContent="❚❚";pp.setAttribute("aria-label","Pausa")};a.onpause=()=>{pp.textContent="▶";pp.setAttribute("aria-label","Reproducir");save()};
 let lastS=0;a.ontimeupdate=()=>{if(!a.duration)return;box.querySelector("[data-ps]").value=Math.round(a.currentTime/a.duration*1000);box.querySelector("[data-pc]").textContent=fmt(a.currentTime);box.querySelector("[data-pd]").textContent=fmt(a.duration);if(Date.now()-lastS>5000){lastS=Date.now();save()}};
 a.onended=()=>{const o=st();delete o[src()];try{localStorage.setItem(LS,JSON.stringify(o))}catch(e){}};
 a.onerror=()=>{box.querySelector(".pt small").textContent="No se pudo cargar el audio"};
 pp.onclick=async()=>{if(!a.src&&!(await load()))return;a.paused?a.play():a.pause()};
 box.querySelector("[data-ps]").oninput=e=>{if(a.duration)a.currentTime=e.target.value/1000*a.duration};
 box.querySelectorAll("[data-pr]").forEach(b=>b.onclick=()=>{a.playbackRate=+b.dataset.pr;paintR();save()});
 box.querySelector("[data-pb]").onclick=()=>{a.currentTime=Math.max(0,a.currentTime-15)};box.querySelector("[data-pf]").onclick=()=>{a.currentTime+=30};
 box.querySelectorAll("[data-pvi]").forEach(b=>b.onclick=async()=>{const was=!a.paused;save();a.pause();k=+b.dataset.pvi;box.querySelectorAll("[data-pvi]").forEach(x=>x.setAttribute("aria-pressed",x===b));if(await load()&&was)a.play()});
 paintR()}
// ---------- teoría ----------
let teoCur=null;const teoCache={};const teoMode=()=>{try{return localStorage.getItem("srs-teo-mode")||"ix"}catch(e){return"ix"}};
function teoListHTML(){return`<div class="stage" style="max-width:none"><h2 style="margin-top:0">Teoría por tema</h2><p style="max-width:65ch">Los apuntes del manual, para leer con calma, con esquemas que puedes tocar. Lee un tema, márcalo como leído y practícalo justo después: así se fija mejor.</p>
 <div class="tgrid">${TEO.map((c,i)=>`<button class="tc" data-ch="${c[0]}"><span class="n">${c[1]?"Tema "+(i+1):"Apéndice"}${HOTT[c[1]]?' · <span class="hotd">● de lo que más cae</span>':""}</span><b>${c[2]}</b><span class="n">${c[3]}</span>${podOf(c[0])?'<span class="pdi">🎧 Pódcast</span>':""}${S.rd[c[0]]?'<span class="rd">✓ Leído</span>':""}</button>`).join("")}</div></div>`}
async function openTeo(id){if(window.__podA){window.__podA.pause();window.__podA=null}teoCur=id;const v=$("#view");v.innerHTML='<p>Cargando…</p>';window.scrollTo(0,0);
 const tm=teoMode(),TK2=cur+"/"+(tm==="txt"?"txt":"ix")+"/"+id,T=(SB.teoria||{})[id];
 if(!teoCache[TK2]){if(!T){v.innerHTML='<p>Este tema aún no tiene teoría.</p>';return}teoCache[TK2]=(tm==="txt"?T.txt:T.ix)||T.ix||T.txt}
 if(view!=="teo"||teoCur!==id)return;
 const i=TEO.findIndex(c=>c[0]===id),c=TEO[i],pv=TEO[i-1],nx=TEO[i+1];
 v.innerHTML=`<div class="row" style="margin:0 0 14px;align-items:center;justify-content:space-between"><div class="tnavr"><button class="btn" data-tl>← Todos los temas</button>${pv?`<button class="btn tpn" data-ch="${pv[0]}" title="${pv[2]}" aria-label="Tema anterior: ${pv[2]}">‹ <span>Anterior</span></button>`:""}${nx?`<button class="btn tpn" data-ch="${nx[0]}" title="${nx[2]}" aria-label="Tema siguiente: ${nx[2]}"><span>Siguiente</span> ›</button>`:""}</div><div class="tmode" role="group" aria-label="Formato"><button data-tm="txt" aria-pressed="${tm==="txt"}">📖 Leer</button><button data-tm="ix" aria-pressed="${tm!=="txt"}">✨ Interactivo</button></div></div><div class="reader"><article class="art">${podHTML(id)}${teoCache[TK2]}
 <div class="endrow"><button class="btn ${S.rd[id]?"":"pri"}" data-rd>${S.rd[id]?"✓ Leído":"Marcar como leído"}</button>${c[1]?`<button class="btn g2" data-pt="${c[1]}">Practicar ${TN[c[1]]} ahora</button>`:""}</div>
 <div class="row">${pv?`<button class="btn" data-ch="${pv[0]}">← ${pv[2]}</button>`:""}${nx?`<button class="btn" data-ch="${nx[0]}">${nx[2]} →</button>`:""}</div></article><nav class="toc" aria-label="En este tema"><b>En este tema</b></nav></div>`;
 const toc=v.querySelector(".toc");v.querySelectorAll(".art h2").forEach((h2,k)=>{h2.id="s-"+k;const a=document.createElement("a");a.href="#";a.textContent=h2.textContent.replace(/IMP|●/g,"").trim();a.onclick=e=>{e.preventDefault();h2.scrollIntoView({behavior:"smooth"})};toc.appendChild(a)});
 if(!toc.querySelector("a"))toc.remove();podInit(v,id);v.querySelectorAll("[data-tm]").forEach(b=>b.onclick=()=>{try{localStorage.setItem("srs-teo-mode",b.dataset.tm)}catch(e){}openTeo(id)});
 v.querySelectorAll(".viz").forEach(el=>{const f=window.VIZ&&window.VIZ[el.dataset.viz];if(f)try{f(el)}catch(e){el.remove()}else el.remove()});
 v.querySelectorAll(".art table").forEach(t=>{const rows=[...t.querySelectorAll("tr")],hd=rows[0]&&rows[0].querySelector("th")?[...rows[0].children].map(c=>c.textContent.trim()):null,n=rows[0]?rows[0].children.length:0;t.classList.add(n>=3?"stk":"two");if(hd){rows[0].classList.add("hr");rows.slice(1).forEach(r=>[...r.children].forEach((c,i)=>{if(hd[i])c.dataset.l=hd[i]}))}})}

// ---------- simulacro ----------
let SIM=null,simT=new Set(),simN=30,simTL=1,simTick=0,simReal=1;
const LT="ABCDE",n1=x=>x==null?"–":(Math.round(x*10)/10).toFixed(1).replace(".",",");
const nc=x=>String(Math.round(x*100)/100).replace(".",",").replace("-","−"),sc=x=>(x<0?"−":"+")+(Number.isInteger(x)?Math.abs(x):Math.abs(x).toFixed(2).replace(".",","));
const simPool=()=>SB.ALL.filter(it=>it.k==="q"&&simT.has(it.t));
const fresh=it=>it.res&&!S.c[it.id];
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// formato del examen real (lo ponen los administradores); si falta, el de la guía docente
const FMT=()=>{const f=SB.fmt||{};return{n:f.preguntas||0,min:f.minutos||0,ac:f.acierto!=null?+f.acierto:1,fa:f.fallo!=null?-Math.abs(+f.fallo):-.2,img:f.img!=null?+f.img/100:null,real:!!(f.preguntas&&f.minutos)}};
const breakeven=f=>-f.fa/(f.ac-f.fa);
function guessTip(f,k){const be=breakeven(f);if(f.fa===0)return"No restan los fallos: <b>responde siempre</b>, aunque sea al azar.";
 const p=[k,k-1,k-2].map(x=>1/x),pc=v=>Math.round(v*100)+" %";
 if(p[0]>be)return`Con ${sc(f.ac)} por acierto y ${sc(f.fa)} por fallo, responder compensa si tienes más de un ${pc(be)} de probabilidad de acertar. Al azar entre ${k} opciones ya es un ${pc(p[0])}: <b>no dejes ninguna en blanco</b>.`;
 if(p[1]>be)return`Responder compensa si tienes más de un ${pc(be)} de probabilidad de acertar. Al azar entre ${k} opciones es solo un ${pc(p[0])}, pero <b>si descartas una opción ya compensa responder</b>.`;
 return`Responder compensa si tienes más de un ${pc(be)} de probabilidad de acertar: <b>responde solo si puedes descartar al menos dos opciones</b>.`}
const nOpt=()=>{const q=SB.ALL.find(it=>it.k==="q");return q?q.o.length:4};
function icsFor(sid){const B=SUBJ[sid],d=B.exam.replace(/-/g,""),m=(B.hr||"").match(/(\d{1,2})[:.](\d{2})\D+(\d{1,2})[:.](\d{2})/);
 const tz="BEGIN:VTIMEZONE\r\nTZID:Europe/Madrid\r\nBEGIN:STANDARD\r\nDTSTART:19701025T030000\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nTZOFFSETFROM:+0200\r\nTZOFFSETTO:+0100\r\nEND:STANDARD\r\nBEGIN:DAYLIGHT\r\nDTSTART:19700329T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0200\r\nEND:DAYLIGHT\r\nEND:VTIMEZONE\r\n";
 const t=(h,mi)=>d+"T"+pad(+h)+pad(+mi)+"00",nx=dk(add(pd(B.exam),1)).replace(/-/g,"");
 const when=m?`DTSTART;TZID=Europe/Madrid:${t(m[1],m[2])}\r\nDTEND;TZID=Europe/Madrid:${t(m[3],m[4])}\r\n`:`DTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${nx}\r\n`;
 const al=(tr,txt)=>`BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${txt}\r\nTRIGGER:${tr}\r\nEND:VALARM\r\n`;
 return"BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Repaso//ES\r\nCALSCALE:GREGORIAN\r\n"+(m?tz:"")+"BEGIN:VEVENT\r\n"+`UID:repaso-${sid}-${d}@repaso\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g,"").slice(0,15)}Z\r\n`+when+
  `SUMMARY:Examen de ${B.name}\r\nDESCRIPTION:${B.fixed?"":"Fecha provisional: compruébala. "}Repasa en Repaso antes de entrar.\r\n`+al("-P3D","Examen de "+B.name+" en 3 días")+al("-P1D","Examen de "+B.name+" mañana")+(m?al("-PT2H","Examen de "+B.name+" en 2 horas"):"")+"END:VEVENT\r\nEND:VCALENDAR\r\n"}
function icsDownload(sid){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([icsFor(sid)],{type:"text/calendar"}));a.download=`examen-${sid}.ics`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function simSetupHTML(){if(!TOPICS.some(t=>simT.has(t)))simT=new Set(TOPICS);const p=simPool(),n=p.length,nf=p.filter(fresh).length,F=FMT(),real=F.real&&simReal;
 return`<div class="stage"><div class="card"><h2 style="margin:0 0 6px">Simulacro con nota</h2><p style="margin:0">Como el examen: sin ver la corrección hasta entregar. Hay ${n} preguntas en los temas marcados${nf?`, de ellas <b>${nf} reservadas que nunca has visto</b>: salen primero, para que cada simulacro sea nuevo`:""}.</p>
 ${F.real?`<h3 class="sh">Formato</h3><div class="chips"><button class="chip" data-sreal="1" aria-pressed="${!!simReal}">Como el examen real: ${F.n} preguntas, ${F.min} min</button><button class="chip" data-sreal="0" aria-pressed="${!simReal}">A mi medida</button></div>`:""}
 <h3 class="sh">Temas</h3><div class="chips">${TOPICS.map(t=>`<button class="chip" data-st="${t}" aria-pressed="${simT.has(t)}">${TN[t]}</button>`).join("")}</div>
 ${real?"":`<h3 class="sh">Número de preguntas</h3><div class="chips">${[20,30,50].map(v=>`<button class="chip" data-sn="${v}" aria-pressed="${simN===v}" ${v>n?"disabled":""}>${v}</button>`).join("")}<button class="chip" data-sn="0" aria-pressed="${simN===0}">Todas (${n})</button></div>
 <h3 class="sh">Tiempo</h3><div class="chips"><button class="chip" data-stl="1" aria-pressed="${simTL===1}">${F.real?`Ritmo del examen (${nc(F.min/F.n)} min por pregunta)`:"1 minuto por pregunta"}</button><button class="chip" data-stl="0" aria-pressed="${simTL===0}">Sin límite</button></div>`}
 <p><b>Puntuación${F.real?" del examen":" de la guía docente"}:</b> ${sc(F.ac)} por acierto, ${sc(F.fa)} por fallo y 0 en blanco. Nota sobre 10.</p>
 <div class="simtip">💡 ${guessTip(F,nOpt())}</div>
 <p class="hint">Marca en cada pregunta si vas <b>seguro</b> o <b>dudas</b>: al entregar verás si te compensa arriesgar y en qué preguntas se te va el tiempo. Las que falles vuelven a tu repaso diario.</p>
 <div class="row"><button class="btn pri" id="sgo" ${n?"":"disabled"}>Empezar simulacro</button><button class="btn" data-ics>📅 Añadir el examen al calendario</button></div></div></div>`}
function simLaunch(){const p=simPool(),F=FMT(),real=F.real&&simReal,n=real?Math.min(F.n,p.length):simN?Math.min(simN,p.length):p.length;
 const pick=(a,k)=>{const out=[],bag=a.slice();while(out.length<k&&bag.length){const tot=bag.reduce((s,q)=>s+q.p,0);let r=Math.random()*tot,j=0;while((r-=bag[j].p)>0&&j<bag.length-1)j++;out.push(bag.splice(j,1)[0])}return out};
 // primero las reservadas sin ver (repartidas por temas al elegirlas con peso), luego el resto
 const fr=p.filter(fresh);let set=pick(fr,Math.min(fr.length,n));
 const rest=p.filter(q=>!set.includes(q)),need=n-set.length,share=F.img!=null?F.img:.5;
 const im=rest.filter(q=>q.img),tx=rest.filter(q=>!q.img),haveIm=set.filter(q=>q.img).length,ni=Math.max(0,Math.min(im.length,Math.round(n*share)-haveIm,need));
 set=set.concat(pick(im,ni),pick(tx,need-ni));if(set.length<n)set=set.concat(pick(p.filter(q=>!set.includes(q)),n-set.length));
 const secs=real?F.min*60:simTL?Math.round(n*(F.real?F.min*60/F.n:60)):-1;
 SIM={set:shuf(set),ans:{},sure:{},sec:{},idx:0,left:secs,total:secs,done:false,real,F,t0:Date.now()};clearInterval(simTick);
 if(SIM.left>0)simTick=setInterval(()=>{if(!SIM||SIM.done){clearInterval(simTick);return}SIM.left--;const e=$("#tm");if(e)e.textContent=fmtT(SIM.left);if(SIM.left<=0)simFinish()},1000);
 render()}
const fmtT=s=>s<0?"sin límite":Math.floor(s/60)+":"+pad(s%60);
function simClock(){const s=SIM;if(!s||s.done)return;const now=Date.now(),q=s.set[s.idx];if(document.visibilityState!=="hidden")s.sec[q.id]=(s.sec[q.id]||0)+(now-s.t0)/1000;s.t0=now}
document.addEventListener("visibilitychange",()=>{if(SIM&&!SIM.done){if(document.visibilityState==="hidden")simClock();else SIM.t0=Date.now()}});
function simExamHTML(){const s=SIM,q=s.set[s.idx],a=s.ans[q.id],na=Object.keys(s.ans).length,su=s.sure[q.id];
 return`<div class="stage"><div class="simbar"><span>Tiempo <b id="tm">${fmtT(s.left)}</b></span><span>${na} de ${s.set.length} respondidas</span><button class="btn g0" id="sfin">Entregar examen</button></div>
 <div class="card"><div class="meta"><span class="tag">${TN[q.t]}</span><span class="r">Pregunta ${s.idx+1} de ${s.set.length}</span></div>
 ${q.img?`<figure data-img="${imgU(q.img)}"><img src="${imgU(q.img)}" alt="Foto o radiografía del caso"><span>Ampliar</span></figure>`:""}
 <div class="q">${q.q}</div><div class="opts">${q.o.map((o,i)=>`<button class="opt ${a===i?"sel":""}" data-so="${i}"><b>${LT[i]}</b><span>${o}</span></button>`).join("")}</div>
 <div class="simsure" role="group" aria-label="¿Cómo de seguro vas?"><button data-ss="1" aria-pressed="${su===1}">✓ Seguro</button><button data-ss="0" aria-pressed="${su===0}">? Dudo</button></div>
 <div class="row"><button class="btn" data-sv="-1" ${s.idx?"":"disabled"}>← Anterior</button>${a!=null?`<button class="btn" data-sb>Dejar en blanco</button>`:""}<span style="flex:1"></span><button class="btn pri" data-sv="1" ${s.idx<s.set.length-1?"":"disabled"}>Siguiente →</button></div>
 <p class="hint">Teclas A-E para responder, S (seguro) y N (dudo), flechas para moverte. Toca otra vez la misma letra para dejarla en blanco.</p></div>
 <h3 class="sh">Hoja de respuestas</h3><div class="bub">${s.set.map((x,k)=>`<button class="${k===s.idx?"cur ":""}${s.ans[x.id]!=null?"an":""}" data-sg="${k}" aria-label="Pregunta ${k+1}">${k+1}${s.sure[x.id]===0?"?":""}</button>`).join("")}</div></div>`}
function simFinish(){const s=SIM;if(!s||s.done)return;simClock();clearInterval(simTick);s.done=true;
 const F=s.F,r=s.set.filter(q=>s.ans[q.id]===q.a).length,w=s.set.filter(q=>s.ans[q.id]!=null&&s.ans[q.id]!==q.a).length;
 s.pts=r*F.ac+w*F.fa;s.nota=Math.max(0,s.pts/(s.set.length*F.ac)*10);s.r=r;s.w=w;
 s.used=Math.round(Object.values(s.sec).reduce((a,b)=>a+b,0));
 const tm={};s.set.forEach(q=>{const x=tm[q.t]||(tm[q.t]=[0,0]);x[1]++;if(s.ans[q.id]===q.a)x[0]++});
 const grp=v=>{const L=s.set.filter(q=>s.ans[q.id]!=null&&s.sure[q.id]===v);return[L.length,L.filter(q=>s.ans[q.id]===q.a).length]};
 s.seg=grp(1);s.dud=grp(0);
 s.set.forEach(q=>{const a=s.ans[q.id];if(a==null)return;if(a!==q.a)grade(q.id,0);else{const c=S.c[q.id];if(!c||c.d<=TK)grade(q.id,2)}});
 const e={d:Date.now(),n:s.set.length,r,w,nota:Math.round(s.nota*100)/100,tm,seg:s.seg,dud:s.dud,sec:s.used};if(s.real)e.real=1;
 S.sims.push(e);save();useSubject(cur);render();window.scrollTo(0,0)}
function simStrategyHTML(s){const F=s.F,be=breakeven(F),bl=s.set.filter(q=>s.ans[q.id]==null).length,out=[];
 const [sn,sr]=s.seg,[dn,dr]=s.dud,pc=(a,b)=>b?Math.round(a/b*100)+" %":"–";
 const pts=(n,r)=>nc(r*F.ac+(n-r)*F.fa);
 let rows=`<tr><th></th><th>Respondidas</th><th>Acertadas</th><th>Puntos</th></tr>`;
 if(sn)rows+=`<tr><td>✓ Seguro</td><td>${sn}</td><td>${pc(sr,sn)}</td><td>${pts(sn,sr)}</td></tr>`;
 if(dn)rows+=`<tr><td>? Dudaba</td><td>${dn}</td><td>${pc(dr,dn)}</td><td>${pts(dn,dr)}</td></tr>`;
 const un=s.set.filter(q=>s.ans[q.id]!=null&&s.sure[q.id]==null);if(un.length){const ur=un.filter(q=>s.ans[q.id]===q.a).length;rows+=`<tr><td>Sin marcar</td><td>${un.length}</td><td>${pc(ur,un.length)}</td><td>${pts(un.length,ur)}</td></tr>`}
 if(dn>=3){const pv=dr*F.ac+(dn-dr)*F.fa;if(Math.abs(pv)<.005)out.push(`En las que dudabas acertaste un ${pc(dr,dn)}: arriesgar ni te sumó ni te restó. Estás justo en el límite (${Math.round(be*100)} %): responde solo si puedes descartar alguna opción.`);else if(pv>0)out.push(`En las que dudabas acertaste un ${pc(dr,dn)}, por encima del ${Math.round(be*100)} % que hace falta para que compense: <b>arriesgar te sumó ${pts(dn,dr)} puntos</b>. Sigue respondiendo cuando dudes.`);
  else out.push(`En las que dudabas acertaste solo un ${pc(dr,dn)} (hace falta más de un ${Math.round(be*100)} %): <b>te restaron ${pts(dn,dr).replace("−","")} puntos</b>. Cuando dudes de verdad, déjala en blanco o descarta opciones antes de responder.`)}
 else if(!sn&&!dn)out.push("La próxima vez marca <b>Seguro</b> o <b>Dudo</b> en cada pregunta: así podré decirte si te compensa arriesgar.");
 if(sn>=3&&sr/sn<.85)out.push(`Ojo: de las que marcaste como seguras fallaste ${sn-sr}. Revisa esas primero en la corrección: son las ideas que crees saber y no sabes.`);
 if(bl&&F.fa!==0&&1/nOpt()>be)out.push(`Dejaste ${bl} en blanco. Con esta puntuación, incluso al azar compensa responder: de media habrías sumado ${nc(bl*(F.ac/nOpt()+F.fa*(1-1/nOpt())))} puntos.`);
 else if(bl&&F.fa===0)out.push(`Dejaste ${bl} en blanco y los fallos no restan: responde siempre.`);
 // tiempo
 const secs=s.set.map(q=>({q,t:s.sec[q.id]||0})),tot=secs.reduce((a,x)=>a+x.t,0),avg=tot/s.set.length,slow=secs.slice().sort((a,b)=>b.t-a.t).slice(0,3).filter(x=>x.t>Math.max(60,avg*1.8));
 const fm=x=>x<60?Math.round(x)+" s":Math.floor(x/60)+" min "+pad(Math.round(x%60))+" s";
 let tline=`Tardaste de media <b>${fm(avg)}</b> por pregunta (${fm(tot)} en total${s.total>0?`, de ${fm(s.total)}`:""}).`;
 if(s.total>0){const per=s.total/s.set.length;tline+=avg>per*1.05?" Vas por encima del ritmo del examen: no te quedes atascado, marca la duda y vuelve al final.":avg<per*.6?" Te sobra tiempo: úsalo para releer las que marcaste como dudosas.":" Buen ritmo."}
 const slowH=slow.length?`<p style="margin:6px 0 0">Las que más tiempo te llevaron: ${slow.map(x=>`<button class="chip" data-sg2="${s.set.indexOf(x.q)}">${s.set.indexOf(x.q)+1} · ${fm(x.t)}</button>`).join(" ")}</p>`:"";
 return`<h3 class="sh">Estrategia</h3>${sn||dn||un.length?`<table class="simtbl">${rows}</table>`:""}${out.map(x=>`<div class="simtip">💡 ${x}</div>`).join("")}<div class="simtip">⏱️ ${tline}${slowH}</div>`}
function simResHTML(){const s=SIM,bl=s.set.length-s.r-s.w,F=s.F;
 const by=Object.keys(TN).map(k=>{const L2=s.set.filter(q=>q.t===k);return L2.length?{k,n:L2.length,r:L2.filter(q=>s.ans[q.id]===q.a).length}:null}).filter(Boolean).sort((a,b)=>a.r/a.n-b.r/b.n);
 const bad=s.set.filter(q=>s.ans[q.id]!==q.a||s.sure[q.id]===0);
 return`<div class="stage"><div class="card"><div class="top" style="align-items:flex-end"><div><div class="hint" style="margin:0">Tu nota${s.real?" (formato real)":""}</div><div class="big" style="font-size:64px;line-height:1;color:${s.nota>=5?"var(--ok)":"var(--ko)"}">${n1(s.nota)}</div></div>
 <div class="kpis" style="flex:1;max-width:420px"><div class="kpi"><b style="color:var(--ok)">${s.r}</b><span>aciertos</span></div><div class="kpi"><b style="color:var(--ko)">${s.w}</b><span>fallos</span></div><div class="kpi"><b>${bl}</b><span>en blanco</span></div></div></div>
 <p>${nc(s.pts)} puntos de ${nc(s.set.length*F.ac)}. ${s.nota>=5?"Aprobado.":"Por debajo del 5: repasa primero los temas de abajo."} Las falladas ya están en tu repaso diario.</p>
 ${simStrategyHTML(s)}
 <h3 class="sh">Por tema, de peor a mejor</h3>${by.map(b=>`<div class="tp2"><span>${TN[b.k]}</span><div class="hb"><i style="width:${b.r/b.n*100}%;background:var(--ok)"></i></div><span class="num">${b.r} de ${b.n}</span></div>`).join("")}
 <div class="row"><button class="btn pri" id="snew">Nuevo simulacro</button><button class="btn" data-go="prog">Ver la evolución de mis notas</button></div></div>
 <h2 class="s">Corrección de lo que fallaste, dejaste en blanco o dudabas</h2>${bad.length?bad.map(q=>{const a=s.ans[q.id],k0=s.set.indexOf(q),ok=a===q.a;return`<div class="card" id="sq${k0}" style="margin-bottom:14px"><div class="meta"><span class="tag">${TN[q.t]}</span><span class="r">Pregunta ${k0+1}${s.sec[q.id]?" · "+Math.round(s.sec[q.id])+" s":""}${s.sure[q.id]===1?" · ibas seguro":s.sure[q.id]===0?" · dudabas":""}</span>${dots(q.p)}</div>
 ${q.img?`<figure data-img="${imgU(q.img)}"><img src="${imgU(q.img)}" alt="Foto o radiografía del caso" loading="lazy"><span>Ampliar</span></figure>`:""}<div class="q">${q.q}</div>
 <div class="opts">${q.o.map((o,k)=>`<div class="opt ${k===q.a?"ok":k===a?"ko":""}"><b>${LT[k]}</b><span>${o}</span></div>`).join("")}</div>
 <div class="verdict ${ok?"ok":"ko"}">${ok?"Acertaste dudando: asegúrala.":(a==null?"En blanco":"Marcaste la "+LT[a])+". Correcta: "+LT[q.a]+"."}</div>${q.x?`<span class="exp">${q.x}</span>`:""}<div class="src">${q.s||""}${q.c&&REL[q.c]?" · "+REL[q.c]:""}</div></div>`}).join(""):"<p>Sin fallos ni dudas. ¡Bien hecho!</p>"}</div>`}
function simHTML(){if(!SIM)return simSetupHTML();if(SIM.done)return simResHTML();return simExamHTML()}
function simAns(i){const s=SIM,q=s.set[s.idx];if(s.ans[q.id]===i)delete s.ans[q.id];else s.ans[q.id]=i;
 const v=$("#view"),a=s.ans[q.id];if(!v.querySelector("[data-so]")){render();return}
 v.querySelectorAll("[data-so]").forEach(b=>b.classList.toggle("sel",+b.dataset.so===a));
 const sp=v.querySelector(".simbar span:nth-child(2)");if(sp)sp.textContent=Object.keys(s.ans).length+" de "+s.set.length+" respondidas";
 const bb=v.querySelector('.bub [data-sg="'+s.idx+'"]');if(bb)bb.classList.toggle("an",a!=null);
 const bl=v.querySelector(".card .row [data-sb]");if(a!=null&&!bl){const r=v.querySelector('.card .row [data-sv="-1"]');r&&r.insertAdjacentHTML("afterend",'<button class="btn" data-sb>Dejar en blanco</button>')}else if(a==null&&bl)bl.remove()}
function simSure(v){const s=SIM,q=s.set[s.idx];s.sure[q.id]=s.sure[q.id]===v?undefined:v;if(s.sure[q.id]===undefined)delete s.sure[q.id];
 const V=$("#view");V.querySelectorAll("[data-ss]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.ss===s.sure[q.id])));
 const bb=V.querySelector('.bub [data-sg="'+s.idx+'"]');if(bb)bb.textContent=(s.idx+1)+(s.sure[q.id]===0?"?":"")}
function simGo(k){simClock();SIM.idx=Math.max(0,Math.min(SIM.set.length-1,k));render();window.scrollTo(0,0)}
// gráfica de notas
function drawSims(){const box=$("#simfig");if(!box)return;const sv=box.querySelector("svg"),tip=box.querySelector(".tip"),D=S.sims;
 const draw=()=>{const W=box.clientWidth,H=box.clientHeight,l=34,r=16,t=14,b=30,n=D.length;
  const x=i=>n<2?l+(W-l-r)/2:l+i*(W-l-r)/(n-1),y=v=>t+(10-v)/10*(H-t-b);
  let g=[0,5,10].map(v=>`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" ${v===5?'stroke-dasharray="5 4" stroke-width="1.5"':""}/><text x="${l-8}" y="${y(v)+4}" text-anchor="end" class="ax">${v}</text>`).join("");
  g+=`<text x="${W-r}" y="${y(5)-6}" text-anchor="end" class="ax">aprobado</text>`;
  if(n>1)g+=`<path d="${D.map((s,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(s.nota).toFixed(1)).join("")}" fill="none" stroke="var(--band)" stroke-width="2" style="stroke:var(--hot)"/>`;
  g+=D.map((s,i)=>`<circle cx="${x(i)}" cy="${y(s.nota)}" r="5" style="fill:${s.nota>=5?"var(--ok)":"var(--ko)"};stroke:var(--card);stroke-width:2"/><circle data-i="${i}" cx="${x(i)}" cy="${y(s.nota)}" r="16" fill="transparent"/>`).join("");
  const L=D[n-1];g+=`<text x="${Math.min(x(n-1),W-r-4)}" y="${y(L.nota)-12}" text-anchor="${n<2?"middle":"end"}" class="ax" style="font-weight:700;fill:var(--ink)">${n1(L.nota)}</text>`;
  const step=Math.max(1,Math.ceil(n/(W<520?4:8)));g+=D.map((s,i)=>i%step&&i!==n-1?"":`<text x="${x(i)}" y="${H-8}" text-anchor="middle" class="ax">${new Date(s.d).getDate()}/${new Date(s.d).getMonth()+1}</text>`).join("");
  sv.setAttribute("viewBox",`0 0 ${W} ${H}`);sv.innerHTML=g;
  sv.querySelectorAll("[data-i]").forEach(c=>{c.onmouseenter=c.onclick=()=>{const s=D[+c.dataset.i],dt=new Date(s.d);tip.innerHTML=`<b>${n1(s.nota)}</b> · ${dt.getDate()}/${dt.getMonth()+1} ${pad(dt.getHours())}:${pad(dt.getMinutes())}<br>${s.n} preguntas: ${s.r} bien, ${s.w} mal`;tip.style.left=Math.min(W-170,Math.max(0,+c.getAttribute("cx")-80))+"px";tip.style.top=Math.max(0,+c.getAttribute("cy")-70)+"px";tip.hidden=false};c.onmouseleave=()=>tip.hidden=true})};
 draw();if(window.__simRO)window.__simRO.disconnect();window.__simRO=new ResizeObserver(draw);window.__simRO.observe(box)}
function simsHTML(){const D=S.sims;if(!D.length)return`<h2 class="s" style="margin-top:0">Notas de los simulacros</h2><p>Aún no has hecho ningún simulacro. <button class="btn" data-go="sim">Hacer el primero</button></p>`;
 const last=D[D.length-1].nota,avg3=D.slice(-3).reduce((s,x)=>s+x.nota,0)/Math.min(3,D.length),best=Math.max(...D.map(x=>x.nota)),prev=D.length>1?D[D.length-2].nota:null;
 return`<h2 class="s" style="margin-top:0">Notas de los simulacros</h2><div class="kpis"><div class="kpi"><b>${n1(last)}</b><span>último${prev!=null?` (${last>=prev?"+":"−"}${n1(Math.abs(last-prev))} respecto al anterior)`:""}</span></div><div class="kpi"><b>${n1(avg3)}</b><span>media de los últimos 3</span></div><div class="kpi"><b>${n1(best)}</b><span>mejor nota</span></div><div class="kpi"><b>${D.length}</b><span>simulacros hechos</span></div></div>
 <div class="fig" id="simfig" style="min-height:240px;margin-top:12px"><svg role="img" aria-label="Evolución de las notas de los simulacros"></svg><div class="tip" hidden></div></div>
 <details style="margin-top:8px"><summary>Ver en tabla</summary><table class="stbl"><tr><th>Fecha</th><th>Preguntas</th><th>Bien</th><th>Mal</th><th>Nota</th></tr>${D.slice().reverse().map(s=>{const d=new Date(s.d);return`<tr><td>${d.getDate()}/${d.getMonth()+1} ${pad(d.getHours())}:${pad(d.getMinutes())}</td><td>${s.n}</td><td>${s.r}</td><td>${s.w}</td><td><b>${n1(s.nota)}</b></td></tr>`}).join("")}</table></details><h2 class="s">Repaso diario</h2>`}
// ---------- vistas ----------
let lastKey="";
function anim(v){const k=view+"|"+(view==="home"?"":cur)+"|"+(view==="teo"?teoCur:"");if(k!==lastKey){lastKey=k;v.classList.remove("vin");void v.offsetWidth;v.classList.add("vin")}}
let navSkip=false,lastNav="";
function navPush(){const k=view+"|"+(view==="home"?"":cur)+"|"+(view==="teo"?teoCur||"":"");if(k===lastNav)return;const first=!lastNav;lastNav=k;if(navSkip)return;
 try{const st={nav:1,v:view,s:view==="home"?null:cur,t:view==="teo"?teoCur:null};first?history.replaceState(st,""):history.pushState(st,"")}catch(e){}}
window.addEventListener("popstate",e=>{if(window.RPUI&&RPUI.isOpen()){RPUI.close();return}
 const st=e.state||{v:"home"};
 navSkip=true;try{
  if(st.v==="home"||!st.s){view="home";render()}
  else if(st.s!==opened){openSubject(st.s,st.v);if(st.t){teoCur=st.t;render()}}
  else{view=st.v;teoCur=st.t||null;if(view==="tema"){Q=[];mode=""}if(view==="hoy"&&pos>=Q.length)startDaily();render()}
 }finally{navSkip=false}window.scrollTo(0,0)});
function render(){if(window.__podA){window.__podA.pause();window.__podA=null}
 const v=$("#view");header();anim(v);navPush();
 if(view==="home"){v.innerHTML=homeHTML();homeFx(v);paintSky();return}
 document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-selected",b.dataset.v===view));
 if(view==="hoy"||(view==="tema"&&Q.length&&mode==="tema")){
  if(view==="hoy"&&mode!=="hoy")startDaily();
  v.innerHTML=`<div class="stage">${pos<Q.length?cardHTML(Q[pos]):doneHTML()}</div>`;
 }else if(view==="tema")v.innerHTML=temaHTML();
 else if(view==="teo"){if(teoCur)openTeo(teoCur);else v.innerHTML=teoListHTML()}
 else if(view==="sim")v.innerHTML=simHTML();
 else if(view==="prog"){v.innerHTML=progHTML();drawSims()}
 else v.innerHTML=metHTML();
}
function temaHTML(){
 return`<div class="stage"><h2 style="margin-top:0">Practicar por tema</h2><p>Elige uno o varios temas: te saco 20 tarjetas mezcladas, primero las pendientes y las que fallas. Cuenta para tu repetición espaciada igual que la sesión diaria.</p>
 <div class="chips">${TOPICS.map(t=>{const a=topicAcc(t);return`<button class="chip" data-t="${t}" aria-pressed="${tsel.has(t)}">${TN[t]}${HOTT[t]?" ●":""}<small>${a==null?"sin datos":Math.round(a*100)+" %"}</small></button>`}).join("")}</div>
 <div class="row"><button class="btn pri" id="goT" ${tsel.size?"":"disabled"}>Empezar con ${tsel.size?[...tsel].map(t=>TN[t]).join(", "):"…"}</button><button class="btn" id="weakT">Elegir mis 2 temas más flojos</button></div>
 <p class="hint">● = de lo que más cae (${Object.keys(HOTT).map(t=>TN[t]).join(", ")}). El % es tu acierto en ese tema.</p></div>`}
function progHTML(){
 const cnt={dom:0,mid:0,ko:0,new:0};I.forEach(it=>cnt[level(S.c[it.id])]++);
 const days=Object.keys(S.log).filter(d=>S.log[d].r>0),tot=days.reduce((s,d)=>s+S.log[d].r,0),okt=days.reduce((s,d)=>s+S.log[d].ok,0);
 const rows=TOPICS.map(t=>{const L2=I.filter(it=>it.t===t),c={dom:0,mid:0,ko:0,new:0};L2.forEach(it=>c[level(S.c[it.id])]++);const a=topicAcc(t),n=L2.length;
  return`<div class="tp"><span>${TN[t]}${HOTT[t]?' <span class="hotd">●</span>':""}</span><div class="bar"><i style="width:${c.dom/n*100}%;background:var(--ok)"></i><i style="width:${c.mid/n*100}%;background:var(--mid)"></i><i style="width:${c.ko/n*100}%;background:var(--ko)"></i></div><span class="num">${a==null?"–":Math.round(a*100)+" %"}</span><button class="btn" data-pt="${t}">Practicar</button></div>`}).join("");
 const hard=I.filter(it=>S.c[it.id]&&S.c[it.id].l>0).sort((a,b)=>S.c[b.id].l-S.c[a.id].l||prio(b)-prio(a)).slice(0,10);
 const strip=s=>s.replace(/<[^>]+>/g,"");
 return simsHTML()+`<div class="kpis"><div class="kpi"><b style="color:var(--ok)">${cnt.dom}</b><span>dominadas (3+ aciertos seguidos)</span></div><div class="kpi"><b style="color:#a8730d">${cnt.mid}</b><span>aprendiendo</span></div><div class="kpi"><b style="color:var(--ko)">${cnt.ko}</b><span>falladas la última vez</span></div><div class="kpi"><b>${cnt.new}</b><span>sin ver, de ${I.length}</span></div><div class="kpi"><b>${tot?Math.round(okt/tot*100)+" %":"–"}</b><span>aciertos en ${tot} respuestas, ${days.length} días</span></div></div>
 <h2 class="s">Por tema</h2><div class="legend" style="opacity:1;color:var(--mut)"><span><i style="background:var(--ok)"></i>dominadas</span><span><i style="background:var(--mid)"></i>aprendiendo</span><span><i style="background:var(--ko)"></i>falladas</span><span><i style="background:var(--new)"></i>sin ver</span><span>· % = acierto</span></div>${rows}
 <h2 class="s">Las que más se te resisten</h2>${hard.length?`<ol class="weak">${hard.map(it=>`<li>${strip(it.q)} <small>· ${TN[it.t]} · fallada ${S.c[it.id].l} ${S.c[it.id].l>1?"veces":"vez"}</small></li>`).join("")}</ol>`:"<p>Aún nada: aparecerán aquí las que falles más de una vez.</p>"}
 <p class="foot"><span id="sync">${syncText()}</span> <button class="btn" id="reset">Reiniciar progreso</button></p>`}
function metHTML(){
 const rem=I.filter(it=>!S.c[it.id]).length,dt=Math.max(1,diff(NOW,TARGET)+1),sim1=add(NOW,Math.max(1,Math.round(diff(NOW,TARGET)/2)));
 const f=d=>d.getDate()+" "+MES[d.getMonth()].slice(0,3);
 return`<div class="prose"><h2 style="margin-top:0">Cómo funciona</h2>
 <p>La forma más eficaz de retener para un examen es <b>obligarte a recordar</b> (no releer) <b>a intervalos crecientes</b>, <b>mezclando temas</b> y practicando con preguntas como las del examen. Este repaso hace las cuatro cosas por ti.</p>
 <h3>Lo que hace cada día</h3><ul>
 <li><b>Repasos:</b> las tarjetas que tocan hoy. Si aciertas, vuelven en 1, 3, 7… días; si fallas, vuelven en la misma sesión y el intervalo se reinicia (algoritmo tipo SM-2, adaptado para que todo vuelva antes del examen).</li>
 <li><b>Nuevas:</b> unas ${Math.ceil(rem/dt)} al día, para haber visto las ${I.length} antes del ${fdl(TARGET)}. Salen primero las que más caen, los temas estrella (${Object.keys(HOTT).map(t=>TN[t]).join(", ")}) y los temas en los que más fallas.</li>
 <li><b>Intercaladas:</b> nunca dos seguidas del mismo tema, como en el examen.</li>
 <li><b>Tú decides cuánto la sabías:</b> en las fichas, sé honesto con «Otra vez / Difícil / Bien / Fácil». En el test, si aciertas dudando, márcalo: vuelve antes.</li></ul>
 <h3>Plan hasta el examen${SB.fixed?"":" (fecha provisional)"}</h3>
 <div class="phase"><b>${f(NOW)} – ${f(TARGET)}</b><span>Una sesión al día (30-60 min): repasos + nuevas. Si un día no puedes, al siguiente se acumulan los repasos; no te saltes dos seguidos.</span></div>
 <div class="phase"><b>${f(sim1)}</b><span>Primer simulacro con nota (pestaña «Simulacro») para ver dónde estás. Luego «Practicar por tema» en tus 2 temas más flojos.</span></div>
 <div class="phase"><b>${f(add(TARGET,1))} – ${f(add(EXAM,-1))}</b><span>Sin nuevas: solo repasos y falladas, segundo simulacro completo y la lista «Las que más se te resisten».</span></div>
 <div class="phase"><b>${f(EXAM)}</b><span>Examen. Como mucho, un vistazo rápido a las trampas por la mañana.</span></div>
 <h3>De dónde salen las ${I.length} tarjetas</h3>
 <p>${SB.FC.length} ${SB.src.replace(" y preguntas"," y "+(I.length-SB.FC.length)+" preguntas")}. Las ${SB.BANCO.filter(q=>q.c==="dud").length} preguntas sin respuesta fiable no entran. Cada pregunta indica si su respuesta está corregida por compañeros o es una propuesta según los apuntes.</p></div>`}
function header(){setTimeout(()=>{window.__sp&&window.__sp();window.__sbR&&window.__sbR()},0);
 if(view==="home"){setPal("home");document.body.classList.add("home");$("#ttl").innerHTML='5º <span class="nf">Odontología</span><span class="ns">Odonto</span> <span class="sem">1er semestre</span>';$("#ico").textContent="";return}
 setPal(cur);document.body.classList.remove("home");paintSky();document.body.dataset.v=view;$("#ttl").innerHTML=`<span class="nf">${SB.name}</span><span class="ns">${SB.short||SB.name}</span>`;$("#ico").textContent=SB.ico;
 const dl=daysLeft();
 $("#cdN").textContent=dl>1?dl+" días":dl===1?"Mañana":dl===0?"Hoy":"–";
 $("#cdT").textContent=dl>=0?"para el examen del "+fdl(EXAM)+", "+SB.hr:"el examen fue el "+fdl(EXAM);
 const l=L(),todo=dueItems().length+quota();
 $("#sTodo").textContent=todo;$("#sHoy").textContent=l.r;
 $("#sDom").textContent=I.filter(it=>level(S.c[it.id])==="dom").length+" / "+I.length;
 let r=0,d=NOW;if(!(S.log[dk(d)]&&S.log[dk(d)].r))d=add(d,-1);while(S.log[dk(d)]&&S.log[dk(d)].r){r++;d=add(d,-1)}
 $("#sRacha").textContent=r;
 // tira de días: del inicio (o hace 3 días) hasta el examen, como mucho 17 días
 const fc={};I.forEach(it=>{const c=S.c[it.id];if(c){const k=c.d<TK?TK:c.d;fc[k]=(fc[k]||0)+1}});
 const rem=I.filter(it=>!S.c[it.id]).length,dt=Math.max(1,diff(NOW,TARGET)+1);
 let s0=START;if(diff(s0,NOW)>3)s0=add(NOW,-3);const nd=Math.min(17,diff(s0,EXAM)+1);
 const cells=[];let mx=1;
 for(let i=0;i<nd;i++){const d=add(s0,i),k=dk(d),past=d<NOW,isT=k===TK,ex=diff(d,EXAM)===0;
  const done=(S.log[k]||{}).r||0;
  const rv=past?0:(fc[k]||0);
  const nw=past||ex?0:isT?quota():(d<=TARGET?Math.ceil(Math.max(0,rem-quota())/Math.max(1,dt-1)):0);
  const tot=done+(past?0:rv+nw);mx=Math.max(mx,tot);cells.push({d,k,past,isT,ex,done,rv,nw})}
 $("#strip").style.setProperty("--nd",nd);
 $("#strip").innerHTML=cells.map(c=>{
  if(c.ex)return`<div class="dy ex"><div class="col"><em>EXAMEN</em></div><b>${c.d.getDate()}</b><span>${"dlmxjvs"[c.d.getDay()]}</span></div>`;
  const h=v=>Math.round(v/mx*100);
  return`<div class="dy${c.past?" past":""}${c.isT?" today":""}" title="${fdl(c.d)}: ${c.done} hechas${c.past?"":", "+c.rv+" repasos y "+c.nw+" nuevas previstas"}"><div class="col"><i style="height:${h(c.nw)}%;background:var(--hdrInk);opacity:.4"></i><i style="height:${h(c.rv)}%;background:#FFC980"></i><i style="height:${h(c.done)}%;background:var(--band)"></i></div><b>${c.d.getDate()}</b><span>${"dlmxjvs"[c.d.getDay()]}</span></div>`}).join("");
}
// ---------- dashboard ----------
const PAL={orto:{a:"#4263EB",p:"#E6ECFF",i:"#1B2A6B"},odp:{a:"#D0612A",p:"#FFE9DD",i:"#6B2B0D"},legal:{a:"#7048E8",p:"#EFEAFF",i:"#3A2480"},gero:{a:"#0B8A6C",p:"#DDF3EA",i:"#0B4A3B"},home:{a:"#0F61F8",p:"#F5F4F0",i:"#0A2871"}};
const PK=["orto","odp","legal","gero"],SCOL=PK.map(k=>PAL[k].a),cix=c=>Math.max(0,PK.indexOf(c));
const PALD={orto:{a:"#5674F0",p:"#1B2247",i:"#DDE4FF"},odp:{a:"#DB6E36",p:"#3A2218",i:"#FFDCC8"},legal:{a:"#8263EE",p:"#261D4A",i:"#E5DCFF"},gero:{a:"#149C7B",p:"#0F3128",i:"#C9EEDF"},home:{a:"#3D7BFF",p:"#000000",i:"#F2F2F2"}};
const isDark=()=>document.documentElement.dataset.mode==="dark",pl=k=>(isDark()?PALD:PAL)[k]||(isDark()?PALD:PAL).home;
function setPal(k){const P=pl(k==="home"?k:(SUBJ[k]&&SUBJ[k].color)||k),r=document.documentElement.style;r.setProperty("--band",P.a);r.setProperty("--hdr",P.p);r.setProperty("--hdrInk",P.i)}
// ---------- cielo animado (hora del día + tiempo) ----------
let WX={c:"clear"};try{const w=JSON.parse(localStorage.getItem("srs-clima")||"null");if(w&&Date.now()-(w.at||0)<864e5)WX=w}catch(e){}
// Tiempo en Barcelona (Open-Meteo, servicio público sin clave). Solo se pide la ciudad, nunca la ubicación del dispositivo.
(async()=>{try{if(!navigator.onLine||(WX.at&&Date.now()-WX.at<18e5))return;
 const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude=41.39&longitude=2.17&current=temperature_2m,weather_code&timezone=Europe%2FMadrid");if(!r.ok)return;
 const d=(await r.json()).current||{},w=d.weather_code;
 const c=w==null?null:w<=1?"clear":w<=3?"clouds":w<=48?"fog":w>=95?"storm":(w>=71&&w<=77)||w===85||w===86?"snow":"rain";if(!c)return;
 WX={c,t:typeof d.temperature_2m==="number"?d.temperature_2m:null,city:"Barcelona",at:Date.now()};
 try{localStorage.setItem("srs-clima",JSON.stringify(WX))}catch(e){}if(view==="home")render();else paintSky()}catch(e){}})();const WXL={clear:"Despejado",clouds:"Nublado",rain:"Lluvia",storm:"Tormenta",fog:"Niebla",snow:"Nieve"};
function dayPh(){const n=Date.now(),{rise,set}=sunT(new Date()),m=6e4;return n<rise-30*m||n>set+40*m?"night":n<rise+150*m?"morning":n<set-60*m?"day":"sunset"}
{const hdr=document.querySelector("header"),tb=document.querySelector(".tbar"),de=document.documentElement;const ro=()=>{const t=tb&&tb.offsetHeight||0;de.style.setProperty("--tbh",(getComputedStyle(tb).position==="sticky"?t:0)+"px");de.style.setProperty("--hh",(hdr.offsetHeight+t)+"px")};const R2=new ResizeObserver(ro);R2.observe(hdr);tb&&R2.observe(tb);
 window.__sp=()=>{const y=scrollY,home=document.body.classList.contains("home");let sp=home?Math.min(1,y/140):Math.min(1,Math.max(0,(y-hdr.offsetHeight+70)/90));if(!home&&getComputedStyle(tb).position!=="sticky")sp=0;de.style.setProperty("--sp",sp.toFixed(3));document.body.classList.toggle("stuck",sp>.5)};addEventListener("scroll",window.__sp,{passive:true});addEventListener("resize",()=>{ro();window.__sp()})}
setInterval(()=>{try{paintSky()}catch(e){}},6e5);
{const sb=document.getElementById("sb"),sbz=document.getElementById("sbz"),sbb=document.getElementById("sbb"),B=document.body,X=new Set();let pin=false,tm=0;try{pin=localStorage.getItem("srs-sb-pin")==="1"}catch(e){}
 const wide=()=>matchMedia("(min-width:1000px)").matches,canHover=()=>matchMedia("(hover:hover)").matches;
 const I=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
 const SUBV=[["hoy","Sesión de hoy"],["teo","Teoría"],["tema","Practicar por tema"],["sim","Simulacro"],["prog","Mi progreso"],["met","Método y plan"]];
 const dleft=d=>Math.max(0,diff(NOW,new Date(d+"T00:00")));
 const draw=()=>{let k=0;const K=()=>`style="--k:${k++}"`;const curS=view==="home"?null:cur;if(curS)X.add(curS);
  let h=`<div class="sbh"><button class="nb sbm ${pin?"on":""}" data-menu title="${pin?"Soltar":"Fijar"} el menú" aria-label="Menú">${I('<path d="M4 7h16M4 12h16M4 17h10"/>')}</button><span class="sbt0"></span><button class="nb" data-close aria-label="Cerrar">${I('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`;
  h+=`<button class="sbi ${view==="home"?"on":""}" data-go="home" ${K()}>${I('<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>')}<span class="tx">Inicio</span></button>`;
  h+=`<div class="sbt">Asignaturas</div>`;
  Object.keys(SUBJ).forEach(sid=>{const S0=SUBJ[sid],P=pl(S0.color),x=X.has(sid);
   h+=`<div class="sbg ${x?"x":""}" style="--c:${P.a}"><button class="sbi ${curS===sid?"on":""}" data-sub="${sid}" ${K()}><i class="dot"></i><span class="tx">${S0.short||S0.name}</span><em>${dleft(S0.exam)} d</em>${I('<path class="chev" d="M9 6l6 6-6 6"/>').replace('<svg','<svg class="chev"')}</button><div class="sbs"><div>${SUBV.map(([v,n])=>`<button class="sbi ${curS===sid&&view===v?"on":""}" data-sid="${sid}" data-v2="${v}">${svg(v)}<span class="tx">${n}</span></button>`).join("")}</div></div></div>`});
  h+=`<div class="sbt">Próximamente</div>`+SOON.map((x,i)=>{const P=pl(x[5]);return`<button class="sbi" disabled style="--c:${P.a}" ${K()}><i class="dot"></i><span class="tx">${x[4]}</span><em>${dleft(x[2])} d</em></button>`}).join("");
  h+=`<div class="sbt">Útil</div><button class="sbi" data-tool="sync" ${K()}>${I('<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M11 17.5h2"/>')}<span class="tx">Mis dispositivos y sincronización</span></button>
   ${RP.me&&RP.me.rol==="admin"?`<button class="sbi" data-tool="admin" ${K()}>${I('<path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z"/>')}<span class="tx">Administrar la clase</span></button>`:""}
   <button class="sbi" data-tool="cal" ${K()}>${I('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>')}<span class="tx">Calendario de exámenes</span></button>
   <button class="sbi" data-tool="theme" ${K()}>${I('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>')}<span class="tx">Tema: ${({auto:"automático",light:"claro",dark:"oscuro"})[document.documentElement.dataset.pref||"auto"]}</span></button>`;
  h+=`<div class="sbf">Desliza desde el borde izquierdo o pasa el ratón para abrirlo.</div>`;
  sb.innerHTML=h;navState();place()};
 const navState=()=>{const n=window.navigation;document.querySelectorAll('[data-nav="fwd"]').forEach(b=>b.disabled=!!(n&&"canGoForward"in n)&&!n.canGoForward);document.querySelectorAll('[data-nav="back"]').forEach(b=>b.disabled=!!(n&&"canGoBack"in n)&&!n.canGoBack)};
 const applyPin=()=>{B.classList.toggle("sb-pin",pin&&wide());try{localStorage.setItem("srs-sb-pin",pin?"1":"0")}catch(e){}requestAnimationFrame(place);setTimeout(place,450)};
 const place=()=>{const m=[...document.querySelectorAll("header [data-menu],.tbar [data-menu],header [data-nav],.tbar [data-nav]")].find(x=>x.getBoundingClientRect().width);if(!m)return;const r=m.getBoundingClientRect();if(r.top<0||r.top>140)return;sb.style.setProperty("--mx",(r.left-(parseFloat(getComputedStyle(B).paddingLeft)||0))+"px");sb.style.setProperty("--my",r.top+"px")};
 const peek=on=>{clearTimeout(tm);if(on)place();if(on){if(!B.classList.contains("sb-pin")&&!sb.classList.contains("open")){if(!sb.classList.contains("peek")){sb.classList.add("peek")}}}else tm=setTimeout(()=>sb.classList.remove("peek"),260)};
 const openO=on=>{if(on)place();sb.classList.toggle("open",on);B.classList.toggle("sb-open",on);if(on)sb.classList.remove("peek")};
 const closeAll=()=>{sb.classList.remove("peek");openO(false)};
 window.__sbR=draw;
 document.addEventListener("click",e=>{const t=e.target.closest("[data-menu],[data-nav]");if(!t)return;
  if(t.hasAttribute("data-menu")){if(wide()){if(B.classList.contains("sb-pin")){pin=false;applyPin();closeAll()}else{pin=true;sb.classList.remove("peek");applyPin()}draw()}else openO(!sb.classList.contains("open"));return}
  const n=t.dataset.nav;if(n==="back")history.back();else if(n==="fwd")history.forward();else{view="home";render();window.scrollTo(0,0)}});
 sb.addEventListener("click",e=>{const t=e.target.closest("button");if(!t||t.disabled)return;
  if(t.hasAttribute("data-pin")){pin=!B.classList.contains("sb-pin");if(!wide()&&pin){pin=true}applyPin();if(pin)closeAll();draw();return}
  if(t.hasAttribute("data-close")){pin=false;applyPin();closeAll();draw();return}
  if(t.dataset.sub){const sid=t.dataset.sub,g=t.parentElement;if(X.has(sid)&&cur===sid&&view!=="home"){X.delete(sid);g.classList.remove("x");return}X.add(sid);g.classList.add("x");if(cur!==sid||view==="home"){openSubject(sid,"hoy")}return}
  const done=()=>{if(!B.classList.contains("sb-pin"))closeAll()};
  if(t.dataset.v2){openSubject(t.dataset.sid,t.dataset.v2);done();return}
  if(t.dataset.go==="home"){view="home";render();window.scrollTo(0,0);done();return}
  const tool=t.dataset.tool;if(tool==="sync"||tool==="admin"){done();window.RPUI&&RPUI.open(tool)}
  else if(tool==="cal"){done();if(view!=="home"){view="home";render()}setTimeout(()=>{const c=document.querySelector(".tl");c&&c.scrollIntoView({behavior:"smooth",block:"center"})},120)}
  else if(tool==="theme"){const o=["auto","light","dark"],c=document.documentElement.dataset.pref||"auto";window.__setTheme(o[(o.indexOf(c)+1)%3]);draw()}});
 sbz.addEventListener("mouseenter",()=>canHover()&&peek(true));sb.addEventListener("mouseenter",()=>peek(true));sb.addEventListener("mouseleave",()=>{if(sb.classList.contains("peek"))peek(false)});
 document.addEventListener("mouseover",e=>{if(canHover()&&e.target.closest&&e.target.closest("[data-menu]")&&wide())peek(true)});
 document.addEventListener("mouseout",e=>{if(e.target.closest&&e.target.closest("[data-menu]")&&!(e.relatedTarget&&sb.contains(e.relatedTarget)))peek(false)});
 sbb.addEventListener("click",()=>openO(false));addEventListener("keydown",e=>{if(e.key==="Escape")closeAll()});
 addEventListener("resize",applyPin);addEventListener("popstate",()=>setTimeout(navState,50));
 // deslizar desde el borde izquierdo en móvil
 let tx=null;addEventListener("touchstart",e=>{const t=e.touches[0];tx=t.clientX<18?t.clientX:null},{passive:true});addEventListener("touchmove",e=>{if(tx!==null&&e.touches[0].clientX-tx>50){openO(true);tx=null}},{passive:true});
 applyPin();draw()}
{const o=document.createElement("div");o.id="osb";o.innerHTML="<i></i>";document.body.appendChild(o);const th=o.firstChild,de=document.documentElement;let hid=0,dy=0,st0=0;
 const pos=()=>{const vh=innerHeight,H=de.scrollHeight;if(H<=vh+1){th.style.display="none";return}th.style.display="";const h=Math.max(36,vh*vh/H),t=(scrollY/(H-vh))*(vh-h);th.style.height=h+"px";th.style.top=t+"px"};
 const show=()=>{pos();o.classList.add("on");clearTimeout(hid);hid=setTimeout(()=>o.classList.remove("on"),1000)};
 addEventListener("scroll",show,{passive:true});addEventListener("resize",pos);new ResizeObserver(pos).observe(document.body);
 addEventListener("mousemove",e=>{if(innerWidth-e.clientX<16)show()},{passive:true});
 th.addEventListener("pointerdown",e=>{e.preventDefault();th.setPointerCapture(e.pointerId);o.classList.add("drag");dy=e.clientY;st0=scrollY});
 th.addEventListener("pointermove",e=>{if(!o.classList.contains("drag"))return;const vh=innerHeight,H=de.scrollHeight,h=th.offsetHeight;scrollTo(0,st0+(e.clientY-dy)*(H-vh)/(vh-h))});
 const up=()=>{o.classList.remove("drag");show()};th.addEventListener("pointerup",up);th.addEventListener("pointercancel",up);pos()}
{let st=0;addEventListener("scroll",()=>{document.documentElement.classList.add("scr");clearTimeout(st);st=setTimeout(()=>document.documentElement.classList.remove("scr"),900)},{capture:true,passive:true})}
window.__themeCh=()=>{try{header();if(view==="home")render()}catch(e){}};document.querySelectorAll(".thm button").forEach(b=>b.addEventListener("click",()=>{const o=["auto","light","dark"];let t=b.dataset.t;if(matchMedia("(max-width:600px)").matches&&b.getAttribute("aria-checked")==="true")t=o[(o.indexOf(t)+1)%3];window.__setTheme(t)}));window.__applyTheme&&window.__applyTheme();
function paintSky(){const b=document.getElementById("skyBg"),c=skyCls();const key=c+Math.floor(Date.now()/6e5);if(b.dataset.c!==key){b.className="sky "+c;b.innerHTML=skyHTML();b.dataset.c=key}const dark=/ph-night|wx-storm/.test(c);document.body.classList.toggle("skydark",dark);document.body.classList.toggle("logow",dark||(/ph-sunset/.test(c)&&/wx-clear|wx-storm/.test(c)))}
function skyCls(){return"ph-"+dayPh()+" wx-"+(WX.c||"clear")}
function sunT(day){const R=Math.PI/180,lat=41.39,lon=2.17,y=day.getFullYear(),doy=Math.round((Date.UTC(y,day.getMonth(),day.getDate())-Date.UTC(y,0,0))/864e5),g=2*Math.PI/365*(doy-1),
 eq=229.18*(7.5e-5+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),
 de=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),
 ha=Math.acos(Math.cos(90.833*R)/(Math.cos(lat*R)*Math.cos(de))-Math.tan(lat*R)*Math.tan(de))/R,b=Date.UTC(y,day.getMonth(),day.getDate());
 return{rise:b+(720-4*(lon+ha)-eq)*6e4,set:b+(720-4*(lon-ha)-eq)*6e4}}
function arc(night){const n=Date.now(),td=sunT(new Date());let t;
 if(night){let a,b;if(n>=td.set){a=td.set;b=sunT(new Date(n+864e5)).rise}else{a=sunT(new Date(n-864e5)).set;b=td.rise}t=(n-a)/(b-a)}
 else t=(n-td.rise)/(td.set-td.rise);
 t=Math.min(1,Math.max(0,t));return`left:calc(var(--sx0,4%) + ${t.toFixed(3)}*var(--sxr,86%) - 32px);right:auto;top:${(6+46*(1-Math.sin(Math.PI*t))).toFixed(1)}%`}
function moonPh(){const d=(Date.now()-Date.UTC(2000,0,6,18,14))/864e5,L=29.530588853;return((d%L)+L)%L/L}
function moonSVG(){const p=moonPh(),rx=Math.abs(Math.cos(2*Math.PI*p)).toFixed(3),wax=p<.5,q=wax?p<.25:p>=.75;
 const lit=`M0,-1 A1,1 0 0 ${wax?1:0} 0,1 A${rx},1 0 0 ${wax?(q?0:1):(q?1:0)} 0,-1Z`;
 return`<svg viewBox="-1.05 -1.05 2.1 2.1" aria-hidden="true"><circle r="1" fill="rgba(244,235,200,.13)"/><path d="${lit}" fill="#F4EBC8"/></svg>`}
function skyHTML(){const ph=dayPh(),c=WX.c||"clear",night=ph==="night";let h='<div class="sk" aria-hidden="true">';
 if(night){for(let i=0;i<26;i++)h+=`<i class="st" style="left:${(i*37)%100}%;top:${(i*53)%70}%;animation-delay:${(i%7)*.5}s"></i>`;h+=`<b class="moon" style="${arc(true)}">${moonSVG()}</b>`}
 else if(c!=="storm"&&c!=="rain"&&c!=="fog")h+=`<b class="sun" style="${arc(false)}"></b>`;
 const nc=c==="clear"?2:c==="clouds"?5:c==="fog"?0:4;for(let i=0;i<nc;i++)h+=`<s class="cl" style="top:${8+(i*23)%55}%;--d:${120+i*35}s;animation-delay:-${i*45}s;transform:scale(${.7+(i%3)*.25})"></s>`;
 if(c==="rain"||c==="storm")for(let i=0;i<46;i++)h+=`<u class="rd" style="left:${(i*29)%100}%;animation-delay:-${(i%9)*.13}s;animation-duration:${.7+(i%4)*.12}s"></u>`;
 if(c==="snow")for(let i=0;i<40;i++)h+=`<u class="sn" style="left:${(i*29)%100}%;animation-delay:-${(i%9)*.6}s;animation-duration:${5+(i%4)}s"></u>`;
 if(c==="storm")h+='<em class="fl"></em>';if(c==="fog")h+='<em class="fg1"></em><em class="fg2"></em>';
 return h+"</div>"}
function homeHTML(){const keep=cur;
 const ring=(v)=>{const c=2*Math.PI*26;return`<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><circle class="fg" cx="32" cy="32" r="26" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${c*(1-v)}"/></svg>`};
 const num=(x,suf="")=>`<data class="cn" data-n="${x}" data-s="${suf}">${x}${suf}</data>`;
 let tot=0;const act={},weakL=[];
 const data=Object.keys(SUBJ).map(sid=>{const ci=cix(SUBJ[sid].color);useSubject(sid);const due=dueItems().length+quota(),dom=I.filter(it=>level(S.c[it.id])==="dom").length,seen=I.filter(it=>S.c[it.id]).length,dl=daysLeft(),last=S.sims.length?S.sims[S.sims.length-1].nota:null,done=L().r,rd=SB.TEO.filter(c=>S.rd[c[0]]).length;tot+=due;
  Object.keys(S.log).forEach(d=>{act[d]=(act[d]||0)+(S.log[d].r||0)});
  TOPICS.forEach(t=>{const a=topicAcc(t);if(a!=null)weakL.push({sid,t,a,tn:TN[t],sn:SB.short||SB.name})});
  return{sid,ci,due,dom,seen,dl,last,done,rd,n:I.length,nt:SB.TEO.length,exam:EXAM,hr:SB.hr,name:SB.name,sh:SB.short||SB.name,fixed:SB.fixed,sims:S.sims.slice(-12).map(x=>({d:x.d,nota:x.nota}))}}).sort((x,y)=>x.dl-y.dl);
 if(keep)useSubject(keep);
 // 3. hoy te toca
 const cand=data.filter(d=>d.due>0&&d.dl>=0).sort((x,y)=>y.due/Math.max(y.dl,1)-x.due/Math.max(x.dl,1));
 let hero;
 if(cand.length){const d=cand[0],mins=Math.max(5,Math.round(d.due*.6/5)*5);
  hero=`<div class="hero" style="--band:${pl(d.sid).a};--p:${pl(d.sid).p};--pi:${pl(d.sid).i}"><div><span class="kick">Hoy te toca</span><h2>${d.name}</h2><p>${d.due} tarjeta${d.due===1?"":"s"} · unos ${mins} min · examen en ${d.dl} día${d.dl===1?"":"s"}${cand.length>1?`. Después, ${cand.slice(1).map(x=>x.sh+" ("+x.due+")").join(", ")}`:""}.</p></div><button class="ia pri big" data-sub="${d.sid}" data-to="hoy" title="Empezar" aria-label="Empezar ${d.name}">${svg("hoy")}<b>Empezar</b></button></div>`}
 else{const d=data.find(x=>x.dl>=0)||data[0];
  hero=`<div class="hero ok"><div><span class="kick">Hoy te toca</span><h2>Repaso del día terminado</h2><p>Buen trabajo. Si te queda energía, haz un simulacro de ${d.name} para medirte.</p></div><button class="ia pri big" data-sub="${d.sid}" data-to="sim" title="Simulacro" aria-label="Simulacro de ${d.name}">${svg("sim")}<b>Simulacro</b></button></div>`}
 // 1. calendario de exámenes
 const tlD=[...data.map(d=>({name:d.sh,exam:d.exam,hr:d.hr,dl:d.dl,ci:d.ci})),...SOON.map((x,k)=>{const e=new Date(x[2]+"T00:00");return{name:x[4],hr:x[3],exam:e,dl:diff(NOW,e),ci:cix(x[5])}})].sort((x,y)=>x.dl-y.dl);
 const maxd=Math.max(...tlD.map(d=>d.dl),7)+(innerWidth<1100?1:4),pc=x=>Math.max(0,Math.min(100,x/maxd*100));
 let ticks="";for(let k=0;k<=maxd;k++){const dd=add(NOW,k);if(dd.getDay()===1&&pc(k)>7)ticks+=`<i class="tk" style="left:${pc(k)}%"><span>${dd.getDate()}/${dd.getMonth()+1}</span></i>`}
 const tl=`<div class="panel tl"><div class="ph"><h3>Calendario de exámenes</h3><span class="mut">las rayas son los lunes</span></div><div class="tlb"><div class="track"><div class="fill"></div>${ticks}<i class="now" style="left:0"><span>Hoy</span></i>${tlD.filter(d=>d.dl>=0).map(d=>`<div class="exm" style="left:${pc(d.dl)}%;--c:${SCOL[d.ci]}" title="${d.name}: ${fdl(d.exam)}"><i></i></div>`).join("")}</div><div class="tll">${tlD.filter(d=>d.dl>=0).map(d=>`<div style="--c:${SCOL[d.ci]}"><i></i><b>${d.name}</b><span>${fdl(d.exam)} · ${d.hr}</span><em>${d.dl===0?"hoy":d.dl===1?"mañana":d.dl+" días"}</em></div>`).join("")}</div></div></div>`;
 // 2. racha y actividad (8 semanas, lunes a domingo)
 let st=0,dd=NOW;if(!act[dk(dd)])dd=add(dd,-1);while(act[dk(dd)]){st++;dd=add(dd,-1)}
 const wd=(NOW.getDay()+6)%7,first=add(NOW,-(7*7+wd)),lv=n=>!n?0:n<10?1:n<25?2:n<50?3:4;
 let cells="",week=0;for(let k=0;k<56;k++){const d=add(first,k),key=dk(d),fut=d>NOW,n=act[key]||0;if(k>=49&&d.getDay()===1)week=0;if(diff(d,NOW)<7&&!fut&&diff(d,NOW)>=0&&k>=49)week+=n;
  cells+=`<i class="l${fut?"f":lv(n)}${key===TK?" td":""}" title="${fdl(d)}: ${fut?"—":n+" tarjeta"+(n===1?"":"s")}"></i>`}
 const wk=Object.keys(act).filter(k=>diff(new Date(k.replace(/-/g,"/")),NOW)<wd+1&&diff(new Date(k.replace(/-/g,"/")),NOW)>=0).reduce((s,k)=>s+act[k],0);
 const hm=`<div class="panel"><div class="ph"><h3>Racha y actividad</h3></div><div class="rk"><div><b>${num(st)}</b><span>día${st===1?"":"s"} seguido${st===1?"":"s"}</span></div><div><b>${num(act[TK]||0)}</b><span>hoy</span></div><div><b>${num(wk)}</b><span>esta semana</span></div></div>
  <div class="hmap"><div class="dw"><span>L</span><span></span><span>X</span><span></span><span>V</span><span></span><span>D</span></div><div class="cells">${cells}</div></div><div class="hml">Menos <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> Más</div></div>`;
 // 4. temas flojos
 weakL.sort((x,y)=>x.a-y.a);const wl=weakL.slice(0,3);
 const wk3=`<div class="panel"><div class="ph"><h3>Temas flojos</h3><span class="mut">% de aciertos</span></div>${wl.length?`<div class="wl">${wl.map(w=>`<div class="wi"><div class="wt"><b>${w.tn}</b><span>${w.sn}</span><div class="wb"><i style="width:${Math.round(w.a*100)}%"></i></div></div><b class="wp">${Math.round(w.a*100)}%</b><button class="ia" data-sub="${w.sid}" data-to="tema" data-pt="${w.t}" title="Practicar este tema" aria-label="Practicar ${w.tn}">${svg("tema")}</button></div>`).join("")}</div>`:`<p class="emp">Cuando hayas respondido al menos 5 preguntas de un tema, aquí verás los que más fallas para practicarlos con un toque.</p>`}</div>`;
 // 5. notas de simulacros
 const ss=data.filter(d=>d.sims.length);let sc;
 if(!ss.length)sc=`<p class="emp">Aún no has hecho ningún simulacro. Aquí verás la evolución de tus notas en cada asignatura.</p>`;
 else{const W=440,H=190,l=30,r=12,t=12,bt=26,mx=Math.max(2,...ss.map(d=>d.sims.length)),X=i=>l+(W-l-r)*(mx===1?0:i/(mx-1)),Y=v=>t+(H-t-bt)*(1-v/10);
  let g="";[0,5,10].forEach(v=>g+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" class="${v===5?"ap":"gl"}"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end">${v}</text>`);
  g+=`<text x="${W-r}" y="${Y(5)-6}" text-anchor="end" class="apt">aprobado</text><text x="${l}" y="${H-6}">1.º</text><text x="${W-r}" y="${H-6}" text-anchor="end">${mx}.º simulacro</text>`;
  ss.forEach(d=>{const c=SCOL[d.ci],pts=d.sims.map((x,i)=>[X(i),Y(x.nota)]);g+=`<polyline class="ln" style="stroke:${c}" points="${pts.map(p=>p.join(",")).join(" ")}"/>`+d.sims.map((x,i)=>`<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="4.5" style="fill:${c}"><title>${d.sh} · ${i+1}.º simulacro: ${n1(x.nota)}</title></circle>`).join("")});
  sc=`<div class="lg">${ss.map(d=>`<span><i style="background:${SCOL[d.ci]}"></i>${d.sh} · último <b>${n1(d.last)}</b></span>`).join("")}</div><svg class="sch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Notas de los simulacros">${g}</svg>`}
 const simP=`<div class="panel"><div class="ph"><h3>Notas de simulacros</h3><span class="mut">sobre 10</span></div>${sc}</div>`;
 const cards=data.map((d,k)=>{const pd=d.n?d.dom/d.n:0;
  return`<div class="sc" style="--i:${k+1};--band:${pl(SUBJ[d.sid].color).a};--p:${pl(SUBJ[d.sid].color).p};--pi:${pl(SUBJ[d.sid].color).i}"><div class="top"><div><h2>${d.name}</h2><div class="ex">${fdl(d.exam)} · ${d.hr}${!d.fixed?" · provisional":""}</div></div><div class="cdw"><b>${num(Math.max(d.dl,0))}</b><span>${d.dl===1?"día":"días"}</span></div></div>
  <div class="bd"><div class="mid"><div class="rw">${ring(pd)}<b>${d.seen?num(Math.round(pd*100),"%"):"–"}</b></div><div class="kv">
   <div><b>${num(d.due)}</b><span>${d.done?"te quedan hoy":"para hoy"}</span></div>
   <div><b>${num(d.seen)}<small>/${d.n}</small></b><span>tarjetas vistas</span></div>
   <div><b>${num(d.rd)}<small>/${d.nt}</small></b><span>temas leídos</span></div>
   <div><b>${d.last==null?"–":n1(d.last)}</b><span>último simulacro</span></div></div></div>
  <div class="pbar" style="margin:0"><i style="width:${d.seen/d.n*100}%"></i></div>
  <div class="acts"><button class="ia pri" data-sub="${d.sid}" data-to="hoy" title="Estudiar" aria-label="Estudiar: ${d.due} para hoy">${svg("hoy")}${d.due?`<b>${d.due}</b>`:""}</button><button class="ia" data-sub="${d.sid}" data-to="teo" title="Teoría" aria-label="Teoría">${svg("teo")}</button><button class="ia" data-sub="${d.sid}" data-to="sim" title="Simulacro" aria-label="Simulacro">${svg("sim")}</button><button class="ia" data-sub="${d.sid}" data-to="prog" title="Mi progreso" aria-label="Mi progreso">${svg("prog")}</button></div></div></div>`}).join("");
 const h=new Date().getHours(),hi=h<14?"Buenos días":h<21?"Buenas tardes":"Buenas noches";
 return`<div class="stage hm" style="max-width:none"><div class="hello"><div class="hx"><h2 data-hi="${hi}">${hi}</h2><p>${tot?`Hoy tienes <b>${tot}</b> tarjeta${tot===1?"":"s"} pendiente${tot===1?"":"s"} entre todas tus asignaturas.`:"Has terminado el repaso de hoy en todas tus asignaturas."}</p>${WX.at?`<span class="wxl">${WXL[WX.c]||""}${WX.t!=null?" · "+Math.round(WX.t)+" °C":""} en Barcelona</span>`:""}</div></div>
 <div class="hg2 an" style="--i:0">${hero}${tl}</div>
 <div class="dash">${cards}${SOON.map((x,k)=>{const sid=x[5],P=pl(sid),dl=diff(NOW,new Date(x[2]+"T00:00"));return`<div class="sc soonc" style="--i:${k+3};--band:${P.a};--p:${P.p};--pi:${P.i}"><div class="top"><div><h2>${x[0]}</h2><div class="ex">${fdl(new Date(x[2]+"T00:00"))} · ${x[3]}</div></div><div class="cdw"><b>${Math.max(dl,0)}</b><span>${dl===1?"día":"días"}</span></div></div><div class="bd sbd"><span class="soon">Próximamente</span><span class="mut">Aún sin fichas ni preguntas</span></div></div>`}).join("")}</div>
 <div class="hg3">${[hm,wk3,simP].map((x,k)=>`<div class="an" style="--i:${k+3}">${x}</div>`).join("")}</div>
</div></div>`}
let ME=((RP.me&&RP.me.nombre)||"").trim().split(/\s+/)[0]||"";
RP.on((t,m)=>{if(t==="me"){ME=((m&&m.nombre)||"").trim().split(/\s+/)[0]||"";if(view==="home")render()}});
function homeFx(v){const hh=v.querySelector(".hello h2");if(hh)hh.textContent=hh.dataset.hi+(ME?", "+ME:"");const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
 requestAnimationFrame(()=>requestAnimationFrame(()=>v.querySelectorAll(".ring .fg").forEach(c=>c.style.strokeDashoffset=c.dataset.off)));
 if(rm)return;v.querySelectorAll("[data-n]").forEach(el=>{const to=+el.dataset.n,suf=el.dataset.s||"";if(!to)return;const t0=performance.now(),D=700;
  const f=now=>{const p=Math.min(1,(now-t0)/D),e=1-Math.pow(1-p,3);el.textContent=Math.round(to*e)+suf;if(p<1)requestAnimationFrame(f)};el.textContent="0"+suf;requestAnimationFrame(f)})}
let opened=null;
function openSubject(sid,to){if(opened!==sid){opened=sid;useSubject(sid);SIM=null;simT=new Set(TOPICS);tsel=new Set();teoCur=null;extra=0;Q=[];mode=""}
 view=to||"hoy";if(view==="hoy")startDaily();try{localStorage.setItem("srs-last",sid)}catch(e){}render();window.scrollTo(0,0)}

// ---------- animación de respuesta: deslizar + reacción ----------
let fxBusy=false,combo=0;const RM=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const REACT=[["💪","¡La próxima sale!","r0"],["😅","Casi, la repasas pronto","r1"],["👍","¡Bien!","r2"],["🎉","¡Fácil!","r3"]];
function burst(x,y,n,cols){const L=document.createElement("div");L.className="fxl";document.body.appendChild(L);
 for(let i=0;i<n;i++){const p=document.createElement("i"),a=Math.random()*Math.PI*2,d=60+Math.random()*110;p.style.cssText=`left:${x}px;top:${y}px;background:${cols[i%cols.length]};--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-40}px;--r:${Math.random()*720-360}deg;animation-delay:${Math.random()*60}ms`;if(i%3===0)p.style.borderRadius="50%";L.appendChild(p)}
 setTimeout(()=>L.remove(),1300)}
function toast(g){const r=REACT[g];let txt=r[1];if(g>=2){combo++;if(combo>=3)txt=`🔥 ${combo} seguidas`}else combo=0;
 const t=document.createElement("div");t.className="fxt "+r[2];t.innerHTML=`<span>${g>=2&&combo>=3?"":r[0]}</span>${txt}`;document.body.appendChild(t);setTimeout(()=>t.remove(),1500)}
function answerFx(g,btn){if(fxBusy)return;const card=$("#view .card");
 if(RM()||!card||Q[pos]==null){if(g>=2)combo++;else combo=0;answer(g);return}
 fxBusy=true;const dir=g>=2?"r":"l",R=card.getBoundingClientRect(),b=btn?btn.getBoundingClientRect():null,cx=b?b.left+b.width/2:R.left+R.width/2,cy=b?b.top+b.height/2:R.top+R.height/2;
 toast(g);
 if(g===3)burst(cx,cy,34,["#0F61F8","#FFC980","#2e9e5b","#d6453a","#17663a"]);else if(g===2)burst(cx,cy,14,["#2e9e5b","#FFC980","#0F61F8"]);
 if(g===0)card.classList.add("shk");
 setTimeout(()=>{card.style.transform="";card.classList.add("out-"+dir)},g===0?260:0);
 setTimeout(()=>{fxBusy=false;answer(g);const n=$("#view .card");if(n){n.classList.add("in-"+dir)}},g===0?520:300)}
// deslizar con el dedo cuando se ven los botones de confianza
(()=>{let sx=0,sy=0,dx=0,on=false,card=null;
 const gs=()=>[...document.querySelectorAll("#view .grades [data-g]")];
 document.addEventListener("touchstart",e=>{if(fxBusy)return;const c=e.target.closest("#view .card");if(!c||!gs().length||e.target.closest("button,a,input,textarea,.viz"))return;card=c;sx=e.touches[0].clientX;sy=e.touches[0].clientY;dx=0;on=false},{passive:true});
 document.addEventListener("touchmove",e=>{if(!card)return;const x=e.touches[0].clientX-sx,y=e.touches[0].clientY-sy;if(!on){if(Math.abs(x)<12)return;if(Math.abs(y)>Math.abs(x)){card=null;return}on=true;card.classList.add("drag")}
  dx=x;card.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;card.dataset.sw=dx>40?"r":dx<-40?"l":""},{passive:true});
 document.addEventListener("touchend",()=>{if(!card)return;const c=card;card=null;c.classList.remove("drag");delete c.dataset.sw;
  if(on&&Math.abs(dx)>90){const b=gs(),pick=dx>0?(b.find(x=>x.dataset.g==="2")||b[b.length-1]):b[0];if(pick){answerFx(+pick.dataset.g,null);return}}
  c.style.transition="transform .25s cubic-bezier(.2,.8,.2,1)";c.style.transform="";setTimeout(()=>c.style.transition="",260)})})();
// ---------- eventos ----------
document.querySelector("nav").onclick=e=>{const b=e.target.closest("button");if(!b)return;view=b.dataset.v;if(view==="tema"){Q=[];mode=""}if(view==="teo")teoCur=null;if(view==="hoy")startDaily();render();window.scrollTo(0,0)};
$("#home").onclick=()=>{view="home";render();window.scrollTo(0,0)};document.querySelector(".tbh").onclick=()=>{view="home";render();window.scrollTo(0,0)};
$("#view").onclick=e=>{const t=e.target;
 if(!t.isConnected||t.closest(".viz"))return;
 if(view==="home"){const b=t.closest("[data-sub]");if(b){if(b.dataset.pt){openSubject(b.dataset.sub,"tema");tsel=new Set([b.dataset.pt]);startTopic();render()}else openSubject(b.dataset.sub,b.dataset.to)}return}
 if(view==="sim"){const so=t.closest("[data-so]");if(so){simAns(+so.dataset.so);return}
  const sv=t.closest("[data-sv]");if(sv){simGo(SIM.idx+ +sv.dataset.sv);return}const sg=t.closest("[data-sg]");if(sg){simGo(+sg.dataset.sg);return}
  if(t.closest("[data-sb]")){const a=SIM.ans[SIM.set[SIM.idx].id];if(a!=null)simAns(a);return}
  const ss=t.closest("[data-ss]");if(ss){simSure(+ss.dataset.ss);return}
  const sg2=t.closest("[data-sg2]");if(sg2){const e=document.getElementById("sq"+sg2.dataset.sg2);if(e)e.scrollIntoView({behavior:"smooth"});return}
  if(t.closest("[data-ics]")){icsDownload(cur);return}
  const sr=t.closest("[data-sreal]");if(sr){simReal=+sr.dataset.sreal;render();return}
  if(t.closest("#sfin")){if(Object.keys(SIM.ans).length<SIM.set.length&&!confirm("Te quedan preguntas sin responder. ¿Entregar igualmente?"))return;simFinish();return}if(t.closest("#sgo")){simLaunch();return}if(t.closest("#snew")){SIM=null;render();return}
  const st=t.closest("[data-st]");if(st){const k=st.dataset.st;if(simT.has(k)){if(simT.size>1)simT.delete(k)}else simT.add(k);render();return}
  const sn=t.closest("[data-sn]");if(sn){simN=+sn.dataset.sn;render();return}const stl=t.closest("[data-stl]");if(stl){simTL=+stl.dataset.stl;render();return}}
 const o=t.closest(".opt");if(o&&phase==="q"&&(view==="hoy"||view==="tema")){pick=+o.dataset.i;phase="a";render();return}
 const g=t.closest("[data-g]");if(g){answerFx(+g.dataset.g,g);return}
 if(t.closest("#show")){phase="a";render();return}
 const f=t.closest("figure");if(f){$("#lb img").src=f.dataset.img;$("#lb").classList.add("on");return}
 if(t.closest("#ext")){extra+=10;startDaily();render();return}
 if(t.closest("#more")){startTopic();render();return}
 const go=t.closest("[data-go]");if(go){view=go.dataset.go;Q=[];mode="";render();return}
 const ch=t.closest(".chip");if(ch){const k=ch.dataset.t;tsel.has(k)?tsel.delete(k):tsel.add(k);render();return}
 if(t.closest("#goT")){startTopic();render();return}
 if(t.closest("#weakT")){tsel=new Set(TOPICS.slice().sort((a,b)=>weak(b)-weak(a)||(HOTT[b]||0)-(HOTT[a]||0)).slice(0,2));render();return}
 const pt=t.closest("[data-pt]");if(pt){tsel=new Set([pt.dataset.pt]);view="tema";startTopic();render();window.scrollTo(0,0);return}
 if(t.closest("#reset")){$("#rm").classList.add("on");return}
 const chb=t.closest("[data-ch]");if(chb){openTeo(chb.dataset.ch);return}
 if(t.closest("[data-tl]")){teoCur=null;render();window.scrollTo(0,0);return}
 const rd=t.closest("[data-rd]");if(rd&&teoCur){if(S.rd[teoCur])delete S.rd[teoCur];else S.rd[teoCur]=Date.now();save();rd.textContent=S.rd[teoCur]?"✓ Leído":"Marcar como leído";rd.classList.toggle("pri",!S.rd[teoCur]);return}};
$("#lb").onclick=()=>$("#lb").classList.remove("on");
$("#rN").onclick=()=>$("#rm").classList.remove("on");
$("#rY").onclick=()=>{S={c:{},log:{},rd:{},sims:[],t:0};save();$("#rm").classList.remove("on");extra=0;startDaily();render()};
document.addEventListener("keydown",e=>{
 if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable)return;
 if($("#lb").classList.contains("on")){if(e.key==="Escape")$("#lb").classList.remove("on");return}
 if($("#rm").classList.contains("on")||e.metaKey||e.ctrlKey||e.altKey)return;
 if(view==="sim"&&SIM&&!SIM.done){const k=e.key.toLowerCase(),i="abcde".indexOf(k);const q=SIM.set[SIM.idx];
  if(i>=0&&i<q.o.length){simAns(i);return}if(k==="s"||k==="n"){simSure(k==="s"?1:0);return}if(e.key==="ArrowRight"){simGo(SIM.idx+1);return}if(e.key==="ArrowLeft"){simGo(SIM.idx-1);return}return}
 const it=Q[pos];if(!it||!(view==="hoy"||view==="tema")||!$(".card .q"))return;
 const k=e.key.toLowerCase();
 if(it.k==="f"&&phase==="q"&&(k===" "||k==="enter")){e.preventDefault();phase="a";render();return}
 if(it.k==="q"&&phase==="q"){let i="abcde".indexOf(k);if(i<0&&/^[1-5]$/.test(k))i=+k-1;if(i>=0&&i<it.o.length){pick=i;phase="a";render()}return}
 if(phase==="a"){const ok=it.k==="f"||pick===it.a;
  if(/^[1-4]$/.test(k)){const g=+k-1;if(it.k==="f"||(ok?g>0:g===0)){answerFx(g)}return}
  if(k===" "||k==="enter"){e.preventDefault();answerFx(ok?2:0)}}});

// cambio de día con la página abierta
setInterval(()=>{const n=day0(new Date());if(dk(n)!==TK){NOW=n;TK=dk(n);if(cur)useSubject(cur);if(view==="home")render();else if(view==="hoy"&&pos>=Q.length){startDaily();render()}else header()}},60000);
const first=(()=>{try{const l=localStorage.getItem("srs-last");if(l&&SUBJ[l])return l}catch(e){}return Object.keys(SUBJ)[0]})();
if(first)useSubject(first);render();
// sincronización: RP lee y escribe el progreso de cada asignatura a través de estas tres funciones
RP.bindProgress(
 sid=>{const B=SUBJ[sid];if(!B)return null;const X=cur===sid?S:B.S;return{c:X.c,log:X.log,rd:X.rd,sims:X.sims,t:X.t}},
 (a,b)=>merge({c:a.c||{},log:a.log||{},rd:a.rd||{},sims:a.sims||[],t:a.t||0},{c:b.c||{},log:b.log||{},rd:b.rd||{},sims:b.sims||[],t:b.t||0}),
 (sid,d)=>{const B=SUBJ[sid];if(!B)return;const X={c:d.c||{},log:d.log||{},rd:d.rd||{},sims:d.sims||[],t:d.t||0};B.S=X;if(cur===sid)S=X;try{localStorage.setItem(B.key,JSON.stringify(X))}catch(e){}});
window.REPASO_SUBJ=SUBJ;
// importar progreso (copia del Repaso antiguo o de otra exportación): se fusiona, nunca se pierde nada
window.REPASO_IMPORT=(sid,d)=>{const B=SUBJ[sid];if(!B)return;if(cur===sid)B.S=S;const n={c:d.c||{},log:d.log||{},rd:d.rd||{},sims:d.sims||[],t:d.t||0};
 const m=merge({c:B.S.c||{},log:B.S.log||{},rd:B.S.rd||{},sims:B.S.sims||[],t:B.S.t||0},n);m.t=Date.now();B.S=m;
 try{localStorage.setItem(B.key,JSON.stringify(m))}catch(e){}if(cur===sid){S=m;useSubject(sid)}RP.queue(sid);render()};
RP.pullAll(Object.keys(SUBJ)).then(ch=>{if(!ch)return;if(cur)useSubject(cur);if(view==="hoy"&&pos===0&&phase==="q")startDaily();if(view==="teo")header();else render()});
RP.on(t=>{if(t==="sync"){const e=document.getElementById("sync");if(e)e.textContent=syncText()}});
function syncText(){const st=RP.status();if(!st.configured)return"Tu progreso se guarda en este dispositivo.";if(!st.online)return st.pending?"Sin conexión: tu progreso está guardado aquí y se sincronizará al volver internet.":"Sin conexión: tu progreso está guardado en este dispositivo.";if(st.pending)return"Sincronizando tu progreso…";return"Tu progreso está sincronizado con tus otros dispositivos"+(st.at?" (último: "+new Date(st.at).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"})+")":"")+"."}
};
