// v14 · The clinical chat can edit the record.
// When you ask for a change («agrega que fuma 10 cigarros al día», «marca disnea como presente»), the AI appends a
// <<<CAMBIOS {json} >>> block; the app applies it at once (only to known fields, never identifiers) and the
// message shows what changed with a «Deshacer» button. The chat is also a tab of the assistance panel.
"use strict";

// ---- What the AI may change: field keys with labels and allowed options ----
let chatCatalogCache = "";
function chatCatalog() {
  if (chatCatalogCache) return chatCatalogCache;
  let lines = ["CAMPOS (clave: etiqueta [opciones])"];
  for (let [s, arr] of Object.entries(fields))
    for (let [k, l, t, o] of arr) {
      if (ID_KEYS.has(k)) continue;
      lines.push(`${k}: ${l} (${sectionLabel(s)})${(t === "select" || t === "multi") && o ? " [" + o + (t === "multi" ? "; varias con |" : "") + "]" : ""}`);
    }
  lines.push("SIGNOS (clave: etiqueta): " + vitals.map(([k, l]) => k + ": " + l).join("; "));
  lines.push("SISTEMAS: claves «Sistema|Síntoma» con estado [" + states.join("|") + "]; detalle en «Sistema|Síntoma|detalle»; nota del sistema en «Sistema|nota».");
  for (let [sys, syms] of Object.entries(ros)) lines.push(`- ${sys}: ${syms}`);
  lines.push("EXPLORACIÓN: región → {\"state\": [" + exstates.join("|") + "], \"note\": hallazgos}. Regiones: " + regions.join("; "));
  return (chatCatalogCache = lines.join("\n"));
}
const CHAT_EDIT_RULES = `

EDITAR EL EXPEDIENTE: si el estudiante te pide agregar, corregir, completar, cambiar o borrar datos del expediente, hazlo tú: al final de la respuesta agrega UNA línea con este formato exacto (JSON válido):
<<<CAMBIOS {"campos":{"clave":"valor"},"signos":{"fc":"88"},"sistemas":{"Respiratorio|Disnea":"Presente"},"exploracion":{"Abdomen":{"state":"Hallazgo anormal","note":"..."}},"medicamentos":[{"name":"","dose":"","route":"","freq":"","reason":"","since":""}],"linea_tiempo":[{"when":"","event":""}]} >>>
Reglas: usa solo claves del CATÁLOGO; incluye solo lo que cambia (omite las secciones vacías); si un campo ya tiene texto y hay que añadir algo, escribe el texto completo resultante (lo anterior más lo nuevo); en listas usa exactamente una de las opciones; para borrar usa "". Redacta con terminología médica. Antes del bloque, di en una línea qué cambiaste. Si la petición es ambigua, pregunta en vez de cambiar. Si no te piden cambios, no agregues el bloque. Nunca escribas nombres, domicilios ni identificadores.

CATÁLOGO:
`;

// ---- Applying and undoing ----
function fieldDef(k) {
  for (let [s, arr] of Object.entries(fields)) {
    let a = arr.find((a) => a[0] === k);
    if (a) return a;
  }
}
const matchOpt = (opts, v) => opts.split("|").find((o) => norm(o) === norm(String(v).trim()));
function applyChatChanges(ch) {
  let x = c(),
    done = [],
    skipped = [],
    str = (v) => (v == null ? "" : String(v));
  for (let [k, v] of Object.entries(ch.campos || {})) {
    let d = fieldDef(k);
    if (!d || ID_KEYS.has(k)) {
      skipped.push(k);
      continue;
    }
    let [, label, t, opts] = d;
    v = str(v);
    if (t === "select" && v) v = matchOpt(opts, v) || "";
    if (t === "multi" && v)
      v = v
        .split("|")
        .map((s) => matchOpt(opts, s))
        .filter(Boolean)
        .join("|");
    if (str(ch.campos[k]) && !v) {
      skipped.push(label);
      continue;
    }
    let old = str(x.f[k]);
    if (old === v) continue;
    done.push({ t: "f", k, label, old, now: v });
    setf(k, v);
  }
  let vk = new Map(vitals);
  for (let [k, v] of Object.entries(ch.signos || {})) {
    if (!vk.has(k)) {
      skipped.push(k);
      continue;
    }
    let old = str(x.v[k]);
    if (old === str(v)) continue;
    done.push({ t: "v", k, label: vk.get(k), old, now: str(v) });
    x.v[k] = str(v);
  }
  for (let [k, v] of Object.entries(ch.sistemas || {})) {
    let [sys, sym, extra] = k.split("|"),
      okSys = ros[sys],
      okSym = sym === "nota" || (okSys && okSys.split("|").includes(sym));
    v = str(v);
    if (!okSys || !okSym || (!extra && sym !== "nota" && v && !states.includes(v)) || (extra && extra !== "detalle")) {
      skipped.push(k);
      continue;
    }
    let old = str(x.ros[k]);
    if (old === v) continue;
    done.push({ t: "ros", k, label: sym === "nota" ? sys + ": nota" : sys + ": " + sym + (extra ? " (detalle)" : ""), old, now: v });
    x.ros[k] = v;
  }
  for (let [r, v] of Object.entries(ch.exploracion || {})) {
    if (!regions.includes(r) || typeof v !== "object") {
      skipped.push(r);
      continue;
    }
    let old = JSON.stringify(x.ef[r] || {}),
      now = { ...(x.ef[r] || {}) };
    if (v.state && exstates.includes(v.state)) now.state = v.state;
    if (v.note != null) now.note = str(v.note);
    if (JSON.stringify(now) === old) continue;
    done.push({ t: "ef", k: r, label: "Exploración: " + r, old, now: JSON.stringify(now) });
    x.ef[r] = now;
  }
  for (let m of ch.medicamentos || []) {
    if (!str(m?.name).trim()) continue;
    let med = { name: str(m.name), dose: str(m.dose), route: str(m.route), freq: str(m.freq), reason: str(m.reason), since: str(m.since) };
    x.meds.push(med);
    done.push({ t: "med", label: "Medicamento agregado", now: [med.name, med.dose, med.route, med.freq].filter(Boolean).join(" "), item: JSON.stringify(med) });
  }
  for (let e of ch.linea_tiempo || []) {
    if (!str(e?.event).trim()) continue;
    let ev = { when: str(e.when), event: str(e.event) };
    x.timeline.push(ev);
    done.push({ t: "tl", label: "Línea de tiempo", now: [ev.when, ev.event].filter(Boolean).join(" — "), item: JSON.stringify(ev) });
  }
  persist();
  return { done, skipped };
}
function undoChat(i) {
  let x = c(),
    m = x.chat?.[i];
  if (!m?.changes || m.undone) return;
  for (let ch of [...m.changes].reverse()) {
    if (ch.t === "f") setf(ch.k, ch.old);
    else if (ch.t === "v") x.v[ch.k] = ch.old;
    else if (ch.t === "ros") x.ros[ch.k] = ch.old;
    else if (ch.t === "ef") x.ef[ch.k] = JSON.parse(ch.old);
    else {
      let list = ch.t === "med" ? x.meds : x.timeline,
        j = list.findIndex((o) => JSON.stringify(o) === ch.item);
      if (j >= 0) list.splice(j, 1);
    }
  }
  m.undone = true;
  persist();
  refreshAfterChat();
  toast("Cambios deshechos");
}

// ---- Messages ----
const short = (s, n = 70) => (String(s).length > n ? String(s).slice(0, n) + "…" : String(s));
function msgHtml(m, i) {
  let ch = m.changes?.length
    ? `<div class="msg-changes ${m.undone ? "undone" : ""}"><b>${m.undone ? "Cambios deshechos" : "Cambios aplicados al expediente"}</b><ul>${m.changes
        .map((c) => `<li><span>${esc(c.label)}:</span> ${c.t === "ef" ? esc(short(JSON.parse(c.now).note || JSON.parse(c.now).state || "")) : esc(short(c.now || "(vacío)"))}</li>`)
        .join("")}</ul>${m.undone ? "" : `<button class="mini" onclick="undoChat(${i})">Deshacer</button>`}</div>`
    : "";
  let sk = m.skipped?.length ? `<p class="note">No se pudo aplicar: ${esc(m.skipped.join(", "))}.</p>` : "";
  return `<div class="msg ${m.role}"><small>${m.role === "user" ? "Tú" : "IA"}</small><div>${esc(m.content)}</div>${ch}${sk}</div>`;
}
const CHAT_EXAMPLES =
  '<p class="note">Pregunta o pide cambios. Ejemplos: «¿Qué diferenciales tengo?», «Agrega que fuma 10 cigarros al día desde hace 15 años», «Marca disnea y ortopnea como presentes», «Corrige la evolución: empezó hace 5 días».</p>';
chatPage = function (x) {
  let msgs = x.chat || [];
  return (
    heading("Chat clínico IA", "Pregunta lo que necesites o pide cambios al expediente: la IA los aplica y puedes deshacerlos.") +
    aiKeyAlert() +
    `<section class="panel chat"><div id="chatLog">${msgs.length ? msgs.map(msgHtml).join("") : CHAT_EXAMPLES}</div><textarea id="chatInput" placeholder="Escribe tu pregunta o el cambio que quieres"></textarea><div class="row"><button id="chatGo" class="primary" onclick="sendChat()">Enviar</button><button class="mini" onclick="dictate('chatInput')">Dictar</button><span class="grow"></span><button class="mini" onclick="clearChat()">Borrar conversación</button></div></section>`
  );
};
function sideChatHtml(x) {
  let msgs = x.chat || [];
  return `<div class="chat side-chat"><div id="sideChatLog">${msgs.length ? msgs.slice(-30).map((m, j) => msgHtml(m, msgs.length - Math.min(30, msgs.length) + j)).join("") : CHAT_EXAMPLES}</div><textarea id="sideChatInput" placeholder="Pregunta o pide un cambio"></textarea><div class="row"><button id="sideChatGo" class="primary" onclick="sendChat('side')">Enviar</button><button class="mini" onclick="dictate('sideChatInput')">Dictar</button><span class="grow"></span><button class="mini" onclick="clearChat()">Borrar</button></div></div>`;
}

sendChat = async function (where) {
  let side = where === "side",
    box = $(side ? "sideChatInput" : "chatInput"),
    x = c(),
    q = box?.value.trim();
  if (!q || !x) return;
  x.chat ??= [];
  x.chat.push({ role: "user", content: q });
  persist();
  refreshChatViews();
  let btns = [$("chatGo"), $("sideChatGo")].filter(Boolean);
  btns.forEach((b) => Object.assign(b, { disabled: true, textContent: "Consultando IA…" }));
  let answer;
  try {
    let history = x.chat.slice(-16).map((m) => ({
      role: m.role,
      content: m.content + (m.changes?.length ? `\n(${m.undone ? "Cambios deshechos" : "Cambios aplicados"}: ${m.changes.map((c) => c.label).join(", ")})` : ""),
    }));
    answer = await aiRequest(
      "chat",
      [
        { role: "user", content: "CASO ACTUAL (datos registrados hasta ahora):\n" + deidentify(caseContext()) },
        { role: "assistant", content: "Entendido, tengo el caso. ¿Qué quieres consultar o cambiar?" },
        ...history,
      ],
      { instructions: CHAT_PROMPT + CHAT_EDIT_RULES + chatCatalog() },
    );
  } catch (e) {
    toast(e.message);
    x.chat.pop();
    refreshChatViews();
    let b = $(side ? "sideChatInput" : "chatInput");
    if (b) b.value = q;
    return;
  }
  let msg = { role: "assistant", content: answer },
    block = answer.match(/<<<\s*CAMBIOS\s*([\s\S]*?)>>>/);
  if (block) {
    msg.content = answer.replace(block[0], "").trim() || "Listo.";
    try {
      let { done, skipped } = applyChatChanges(JSON.parse(block[1].trim()));
      if (done.length) msg.changes = done;
      if (skipped.length) msg.skipped = skipped;
      if (done.length) toast(done.length + " cambio(s) aplicados al expediente");
    } catch {
      msg.skipped = ["no se pudo leer la propuesta de cambios; pídelo de nuevo"];
    }
  }
  if (c() === x) {
    x.chat.push(msg);
    persist();
    refreshAfterChat();
  }
};
clearChat = function () {
  if (!confirm("¿Borrar la conversación de esta consulta? Los cambios ya aplicados se conservan.")) return;
  c().chat = [];
  persist();
  refreshChatViews();
};
function refreshChatViews() {
  if (page === "chat") renderMain();
  if (sideTab === "chat") renderSide();
  for (let id of ["chatLog", "sideChatLog"]) $(id)?.lastElementChild?.scrollIntoView({ block: "nearest" });
}
// After the AI edits the record, show the new values in the open form too.
function refreshAfterChat() {
  if (page !== "chat") {
    let y = window.scrollY;
    renderMain();
    window.scrollTo(0, y);
  }
  refreshNavMarks();
  updateHeaderPatient();
  refreshChatViews();
}

// ---- Assistance panel with two tabs: Asistencia | Chat IA ----
let sideTab = "help";
function sideHead() {
  return `<div class="side-head"><button class="seg ${sideTab === "help" ? "on" : ""}" onclick="setSideTab('help')">Asistencia</button><button class="seg ${sideTab === "chat" ? "on" : ""}" onclick="setSideTab('chat')">Chat IA</button><button class="close" onclick="toggleSide()" aria-label="Cerrar asistente">${icon("x")}</button></div>`;
}
function setSideTab(t) {
  sideTab = t;
  renderSide();
  if (t === "chat") $("sideChatInput")?.focus();
}
const prevSidebarDesign = sidebar;
function renderSide() {
  let side = $("side"),
    x = c();
  if (!side) return;
  side.dataset.vid = x?.id || "";
  if (sideTab === "chat") {
    side.innerHTML = sideHead() + (x ? sideChatHtml(x) : '<p class="note">Abre un expediente para usar el chat.</p>');
    $("sideChatLog")?.lastElementChild?.scrollIntoView({ block: "nearest" });
    return;
  }
  prevSidebarDesign();
  side.insertAdjacentHTML("afterbegin", sideHead());
}
// sidebar() runs on every keystroke: while the chat tab is open, leave it alone so typing in it is not lost.
sidebar = function () {
  if (sideTab === "chat" && $("sideChatInput") && $("side").dataset.vid === (c()?.id || "")) return;
  renderSide();
};
