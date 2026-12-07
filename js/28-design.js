// v13 design: grouped menu with progress, patient bar, in-page jump chips, collapsible panels,
// compact field guides, dictation in the label row, auto-growing text boxes.
// Only changes presentation: every field, id and handler from the earlier files stays the same.
"use strict";

// ---- Icons (simple strokes, 24×24) ----
const ICONS = {
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  pill: "M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7zM8.5 8.5l7 7",
  calc: "M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1",
  spark: "M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8zM19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z",
  chat: "M4 5h16v11H9l-5 4z",
  book: "M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z",
  shelf: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l3-1 3 15-3 1z",
  quote: "M5 7h5v5H7l-2 4M14 7h5v5h-3l-2 4",
  export: "M12 3v12M7 8l5-5 5 5M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM19 11a7 7 0 0 1-14 0M12 18v3",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
};
const icon = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;

// ---- Menu groups ----
const NAV_GROUPS = [
  ["", ["exp"]],
  ["Interrogatorio", ["ficha", "motivo", "ahf", "apnp", "vacc", "app", "meds", "repro", "ros"]],
  ["Exploración y cierre", ["ef", "lab", "integ", "soap", "present", "bib"]],
  ["Inteligencia artificial", ["ai", "chat"]],
  ["Consulta", ["farm", "tools", "material", "refs"]],
  ["Sistema", ["export", "config"]],
];
const NAV_ICONS = { exp: "folder", farm: "pill", tools: "calc", ai: "spark", chat: "chat", material: "book", refs: "shelf", export: "export", config: "gear" };
const recordSections = () => sections.filter(([k, l]) => /^\d/.test(l) && k !== "material").map(([k]) => k);
const sectionLabel = (k) => (sections.find((s) => s[0] === k)?.[1] || k).replace(/^\d+[a-z]? · /, "");
const sectionNum = (k) => (sections.find((s) => s[0] === k)?.[1].match(/^(\d+[a-z]?) · /) || [])[1]?.replace(/^0/, "");

// A section counts as started when it holds any recorded data.
function sectionFilled(k, x = c()) {
  if (!x) return false;
  let has = (v) => v != null && String(v).trim() !== "" && v !== "No interrogado" && v !== "No explorado";
  if (fields[k] && fields[k].some(([key]) => key !== "etapa" && has(x.f[key]))) return true;
  if (k === "motivo") return Object.keys(x.f).some((key) => key.startsWith("sym_") && has(x.f[key])) || x.timeline.length > 0;
  if (k === "ros") return Object.values(x.ros).some(has);
  if (k === "ef") return Object.values(x.v).some(has) || Object.values(x.ef).some((e) => Object.values(e || {}).some(has));
  if (k === "meds") return x.meds.length > 0;
  if (k === "vacc") return Object.keys(x.vaccination?.records || {}).length > 0;
  if (k === "lab") return x.labs.length > 0;
  if (k === "soap") return x.soapNotes.length > 0;
  if (k === "present") return !!(x.presentation?.approved || x.presentation?.draft);
  if (k === "bib") return x.bibliography.length > 0;
  return false;
}
function recordProgress(x = c()) {
  let ks = recordSections();
  return { done: ks.filter((k) => sectionFilled(k, x)).length, total: ks.length };
}

function navHtml() {
  let x = c(),
    used = new Set(NAV_GROUPS.flatMap(([, ks]) => ks)),
    groups = [...NAV_GROUPS, ["Otros", sections.map(([k]) => k).filter((k) => !used.has(k))]],
    item = (k) => {
      if (!sections.some((s) => s[0] === k)) return "";
      let n = recordSections().includes(k) && sectionNum(k),
        done = n && sectionFilled(k, x);
      return `<button class="nav-item ${k === page ? "active" : ""}" data-k="${k}" onclick="go('${k}')">${
        n ? `<span class="num ${done ? "done" : ""}">${done ? "✓" : esc(n)}</span>` : `<span class="num ico">${icon(NAV_ICONS[k] || "book")}</span>`
      }<span class="nl">${esc(sectionLabel(k))}</span></button>`;
    },
    pr = x ? recordProgress(x) : null;
  return (
    (pr
      ? `<div class="nav-progress"><div class="row"><small>Avance de la historia</small><b>${pr.done}/${pr.total}</b></div><div class="progress"><i style="width:${(pr.done / pr.total) * 100}%"></i></div></div>`
      : "") +
    groups
      .filter(([, ks]) => ks.length)
      .map(([t, ks]) => `<div class="nav-group">${t ? `<small class="nav-title">${esc(t)}</small>` : ""}${ks.map(item).join("")}</div>`)
      .join("")
  );
}
const prevRenderDesign = render;
render = function () {
  prevRenderDesign();
  $("nav").innerHTML = navHtml();
  $("nav").querySelector(".active")?.scrollIntoView({ block: "nearest" });
};
// Keep the ✓ marks and the progress current without re-rendering the page.
function refreshNavMarks() {
  let nav = $("nav"),
    x = c();
  if (!nav || !x) return;
  for (let b of nav.querySelectorAll(".nav-item[data-k]")) {
    let k = b.dataset.k,
      n = recordSections().includes(k) && sectionNum(k),
      s = b.querySelector(".num");
    if (!n || !s) continue;
    let done = sectionFilled(k, x);
    s.classList.toggle("done", done);
    s.textContent = done ? "✓" : n;
  }
  let pr = recordProgress(x),
    p = nav.querySelector(".nav-progress");
  if (p) {
    p.querySelector("b").textContent = pr.done + "/" + pr.total;
    p.querySelector("i").style.width = (pr.done / pr.total) * 100 + "%";
  }
}

// ---- Patient bar ----
function patientName(x) {
  let f = x.f,
    full = [f.nombre, f.ap_pat, f.ap_mat].map((s) => String(s || "").trim()).filter(Boolean).join(" ");
  return full || patient()?.code || "Caso sin nombre";
}
function initials(name) {
  return (
    name
      .split(/\s+/)
      .filter((w) => /^[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(w))
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "?"
  );
}
function vitalChips(x) {
  let v = x.v || {},
    a = [];
  if (v.pas && v.pad) a.push(["TA", v.pas + "/" + v.pad]);
  if (v.fc) a.push(["FC", v.fc]);
  if (v.fr) a.push(["FR", v.fr]);
  if (v.temp) a.push(["T", v.temp + "°"]);
  if (v.spo) a.push(["SpO₂", v.spo + "%"]);
  return a.map(([k, val]) => `<span class="vchip"><small>${k}</small>${esc(String(val))}</span>`).join("");
}
function patientBar(x) {
  let f = x.f,
    p = patient(),
    name = patientName(x),
    vi = p ? p.visits.findIndex((v) => v.id === x.id) + 1 : 1,
    meta = [f.edad ? f.edad + " años" : "", f.sexo && f.sexo !== "No especificado" ? f.sexo : "", f.etapa, "Consulta " + vi].filter(Boolean),
    i = sections.findIndex((s) => s[0] === page),
    prev = sections[Math.max(0, i - 1)][0],
    next = sections[Math.min(sections.length - 1, i + 1)][0];
  return `<div id="pbar"><div class="pb-id"><span class="avatar">${esc(initials(name))}</span><div class="pb-txt"><b>${esc(name)}</b><small>${esc(meta.join(" · "))}</small></div></div>
  <div class="pb-mid">${f.mot ? `<span class="pb-mot" title="Motivo de consulta"><small>Motivo</small>${esc(f.mot)}</span>` : ""}${vitalChips(x)}</div>
  <div class="pb-nav"><button class="mini" onclick="go('${prev}')" aria-label="Apartado anterior">${icon("left")}</button><button class="mini primary" onclick="go('${next}')" aria-label="Apartado siguiente">${icon("right")}</button></div></div>`;
}

// ---- Field guides: shown on empty fields, folded once the field has an answer ----
function applyHintMode() {
  let m = settings().hints || "empty";
  document.body.classList.toggle("hints-empty", m === "empty");
  document.body.classList.toggle("hints-none", m === "none");
}
function cycleHints() {
  let order = ["empty", "all", "none"],
    m = settings().hints || "empty";
  saveSettings({ hints: order[(order.indexOf(m) + 1) % 3] });
  applyHintMode();
  renderMain();
}
function fieldControl(fld) {
  return fld.querySelector(":scope > textarea, :scope > input:not([type=checkbox]):not([type=radio]), :scope > select");
}
function markFilled(fld) {
  let el = fieldControl(fld);
  fld.classList.toggle("filled", !!(el && String(el.value).trim()));
}
function toggleHint(btn, e) {
  e.preventDefault();
  e.stopPropagation();
  btn.closest(".fld").classList.toggle("show");
}

// ---- Collapsible panels and jump chips ----
const panelOpen = {}; // "page|title" → true (open) / false (folded); guides start folded
const GUIDE_PANEL = /^(Estrategia de entrevista|Cómo integrar|Guía de preguntas|Guía de )/;
function panelKey(h) {
  return page + "|" + h.textContent.trim();
}
function togglePanel(sec, force) {
  let h = sec.querySelector(":scope > h2"),
    open = force ?? sec.classList.contains("collapsed");
  sec.classList.toggle("collapsed", !open);
  h?.setAttribute("aria-expanded", open);
  if (h) panelOpen[panelKey(h)] = open;
  if (open) sec.querySelectorAll("textarea").forEach(autoGrow);
}
function jumpTo(i) {
  let sec = $("main").querySelectorAll(":scope > .panel")[i];
  if (!sec) return;
  if (sec.classList.contains("collapsed")) togglePanel(sec, true);
  sec.scrollIntoView({ behavior: "smooth", block: "start" });
}
function setAllPanels(open) {
  for (let sec of $("main").querySelectorAll(":scope > section.panel")) if (sec.querySelector(":scope > h2")) togglePanel(sec, open);
}

function autoGrow(t) {
  if (!t.offsetParent) return;
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight + 2, 420) + "px";
}

function enhanceMain() {
  let m = $("main");
  if (!m) return;
  let panels = [...m.querySelectorAll(":scope > section.panel")],
    titled = [];
  panels.forEach((sec) => {
    let h = sec.querySelector(":scope > h2");
    if (!h) return;
    let guide = GUIDE_PANEL.test(h.textContent.trim());
    sec.classList.add("fold");
    if (guide) sec.classList.add("guide");
    h.setAttribute("role", "button");
    h.tabIndex = 0;
    h.onclick = (e) => {
      if (e.target.closest("button,a,input,select,label")) return;
      togglePanel(sec);
    };
    let open = panelOpen[panelKey(h)] ?? !guide;
    sec.classList.toggle("collapsed", !open);
    h.setAttribute("aria-expanded", open);
    // A panel of only long text boxes (PEPA, ALICIA) uses two columns.
    let g = sec.querySelector(":scope > .grid");
    if (g && g.querySelectorAll("textarea").length >= 4 && !g.querySelector("input:not([type=checkbox]):not([type=radio]), select")) sec.classList.add("dense");
    if (!guide) titled.push([panels.indexOf(sec), h.textContent.trim()]);
  });

  // Jump chips under the heading when the page has several panels; guide switch when it has field guides
  let h1 = m.querySelector(":scope > h1"),
    hasHints = m.querySelector(".question, p.tip"),
    hint = settings().hints || "empty";
  if (h1 && (titled.length >= 3 || hasHints)) {
    let desc = h1.nextElementSibling?.classList.contains("muted") ? h1.nextElementSibling : h1;
    desc.insertAdjacentHTML(
      "afterend",
      `<div class="jump"><div class="chips">${
        titled.length >= 3 ? titled.map(([i, t]) => `<button class="chip" onclick="jumpTo(${i})">${esc(t.replace(/\s*\(.*\)$/, ""))}</button>`).join("") : ""
      }</div>${
        hasHints
          ? `<button class="chip ghost" onclick="cycleHints()" title="Cómo preguntar y sugerencias de cada campo">Guías: <b>${hint === "all" ? "siempre" : hint === "none" ? "ocultas" : "solo vacíos"}</b></button>`
          : ""
      }${titled.length >= 3 ? '<button class="chip ghost" onclick="setAllPanels(false)">Contraer</button><button class="chip ghost" onclick="setAllPanels(true)">Expandir</button>' : ""}</div>`,
    );
  }

  // Fields: guides fold when answered; dictation moves to the label row
  for (let el of m.querySelectorAll(".question, p.tip")) {
    let fld = el.parentElement;
    if (!fld || fld.classList.contains("fld")) continue;
    fld.classList.add("fld");
    let lab = fld.querySelector(":scope > label");
    if (lab) lab.insertAdjacentHTML("beforeend", '<button type="button" class="hint-pill" onclick="toggleHint(this,event)" aria-label="Ver guía de pregunta">?</button>');
    markFilled(fld);
  }
  for (let b of m.querySelectorAll('button[onclick^="dictate("]')) {
    let wrap = b.parentElement,
      lab = wrap?.querySelector(":scope > label");
    b.classList.add("dict");
    b.innerHTML = icon("mic") + "<span>Dictar</span>";
    b.type = "button";
    if (lab && wrap.querySelector(":scope > textarea")) {
      lab.classList.add("has-dict");
      lab.append(b);
    }
  }
  for (let t of m.querySelectorAll("textarea")) autoGrow(t);

  // Patient bar on record pages
  let x = c();
  if (x && !["exp", "config"].includes(page) && sections.some((s) => s[0] === page)) m.insertAdjacentHTML("afterbegin", patientBar(x));
}

const prevRenderMainDesign = renderMain;
renderMain = function () {
  prevRenderMainDesign();
  enhanceMain();
};

// Live behaviour, delegated once
document.addEventListener("input", (e) => {
  if (e.target.matches?.("main textarea")) autoGrow(e.target);
});
document.addEventListener("change", (e) => {
  let fld = e.target.closest?.("main .fld");
  if (fld) markFilled(fld);
  if (e.target.closest?.("main")) {
    refreshNavMarks();
    let bar = $("pbar");
    if (bar && c()) bar.outerHTML = patientBar(c());
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("main .panel.fold > h2")) {
    e.preventDefault();
    togglePanel(e.target.parentElement);
  }
});
applyHintMode();
