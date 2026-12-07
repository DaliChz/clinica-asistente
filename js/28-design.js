// v13–14 design: tabs in the order of the paper form, steps inside each tab, patient in the header,
// assistance panel docked on the right, in-page jump chips, collapsible panels,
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

// ---- Navigation: tabs that follow the order of the paper form, steps inside each tab ----
// [id, tab label, icon, sections]. Tabs marked "record" count toward the history progress.
const NAV_GROUPS = [
  ["exp", "Expedientes", "folder", ["exp"]],
  ["ficha", "Ficha y motivo", "id", ["ficha", "motivo"], true],
  ["ant", "Antecedentes", "list", ["ahf", "apnp", "vacc", "app", "meds", "repro"], true],
  ["ros", "Sistemas", "pulse", ["ros"], true],
  ["ef", "Exploración", "steth", ["ef", "lab"], true],
  ["plan", "Diagnóstico y plan", "clip", ["integ", "soap", "present", "bib"], true],
  ["ia", "IA", "spark", ["ai", "chat"]],
  ["ref", "Consulta", "book", ["farm", "tools", "material", "refs"]],
  ["sys", "Respaldo y ajustes", "gear", ["export", "config"], false, true],
];
Object.assign(ICONS, {
  id: "M4 5h16v14H4zM8 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0M6.5 16c.6-1.6 2-2.5 3.5-2.5s2.9.9 3.5 2.5M15 9h3M15 13h3",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  pulse: "M3 12h4l2-5 4 10 2-5h6",
  steth: "M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2M18 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  clip: "M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12h8M8 16h5",
  x: "M6 6l12 12M18 6L6 18",
});
const NAV_ICONS = { exp: "folder", farm: "pill", tools: "calc", ai: "spark", chat: "chat", material: "book", refs: "shelf", export: "export", config: "gear" };
const recordFlow = () => NAV_GROUPS.filter((g) => g[4]).flatMap((g) => g[3]).filter((k) => sections.some((s) => s[0] === k));
const recordSections = recordFlow;
const sectionLabel = (k) => (sections.find((s) => s[0] === k)?.[1] || k).replace(/^\d+[a-z]? · /, "");
const sectionNum = (k) => (sections.find((s) => s[0] === k)?.[1].match(/^(\d+[a-z]?) · /) || [])[1]?.replace(/^0/, "");
const groupOf = (k) => NAV_GROUPS.find((g) => g[3].includes(k)) || ["otros", "Otros", "book", sections.map(([s]) => s).filter((s) => !NAV_GROUPS.some((g) => g[3].includes(s)))];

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
  let ks = recordFlow();
  return { done: ks.filter((k) => sectionFilled(k, x)).length, total: ks.length };
}

function tabsHtml() {
  let x = c(),
    cur = groupOf(page)[0];
  return NAV_GROUPS.filter((g) => !g[5])
    .map(([id, label, ic, ks, rec]) => {
      let n = rec && x ? ks.filter((k) => sectionFilled(k, x)).length : 0,
        badge = rec && x ? `<span class="tab-count ${n === ks.length ? "full" : ""}">${n === ks.length ? "✓" : n + "/" + ks.length}</span>` : "";
      return `<button class="tab ${id === cur ? "active" : ""}" data-g="${id}" onclick="go('${ks[0] === "exp" || !x || !rec ? ks[0] : ks.find((k) => !sectionFilled(k, x)) || ks[0]}')">${icon(ic)}<span class="tl">${esc(label)}</span>${badge}</button>`;
    })
    .join("");
}
function stepsHtml() {
  let [, label, , ks, rec] = groupOf(page),
    x = c();
  if (ks.length < 2) return "";
  return `<div class="steps" role="tablist" aria-label="${esc(label)}">${ks
    .filter((k) => sections.some((s) => s[0] === k))
    .map((k) => {
      let n = sectionNum(k),
        done = rec && x && sectionFilled(k, x);
      return `<button class="step ${k === page ? "active" : ""} ${done ? "done" : ""}" data-k="${k}" onclick="go('${k}')">${
        rec ? `<span class="num">${done ? "✓" : esc(n || "")}</span>` : `<span class="num ico">${icon(NAV_ICONS[k] || "book")}</span>`
      }<span>${esc(sectionLabel(k))}</span></button>`;
    })
    .join("")}</div>`;
}
const prevRenderDesign = render;
render = function () {
  prevRenderDesign();
  $("nav").innerHTML = tabsHtml();
  $("nav").querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  updateHeaderPatient();
};
// Keep the ✓ marks current without re-rendering the page.
function refreshNavMarks() {
  if (!$("nav")) return;
  $("nav").innerHTML = tabsHtml();
  let x = c();
  for (let b of document.querySelectorAll("main .step[data-k]")) {
    let done = groupOf(b.dataset.k)[4] && x && sectionFilled(b.dataset.k, x),
      s = b.querySelector(".num:not(.ico)");
    b.classList.toggle("done", !!done);
    if (s) s.textContent = done ? "✓" : sectionNum(b.dataset.k) || "";
  }
}
// "Siguiente: Heredofamiliares" follows the form, skipping reference pages.
buttons = function () {
  let flow = recordFlow(),
    i = flow.indexOf(page);
  if (i < 0) return "";
  let prev = flow[i - 1],
    next = flow[i + 1];
  return `<div class="row flow-nav">${prev ? `<button onclick="go('${prev}')">${icon("left")}<span>${esc(sectionLabel(prev))}</span></button>` : ""}<span class="grow"></span>${
    next ? `<button class="primary" onclick="go('${next}')"><span>Siguiente: ${esc(sectionLabel(next))}</span>${icon("right")}</button>` : `<button class="primary" onclick="printForm()">Generar PDF del formato</button>`
  }</div>`;
};

// ---- Patient in the header ----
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
function updateHeaderPatient() {
  let el = $("hpatient"),
    x = c();
  if (!el) return;
  document.body.classList.toggle("has-patient", !!x);
  if (!x) return (el.innerHTML = "");
  let f = x.f,
    p = patient(),
    name = patientName(x),
    vi = p ? p.visits.findIndex((v) => v.id === x.id) + 1 : 1,
    meta = [f.edad ? f.edad + " años" : "", f.sexo && f.sexo !== "No especificado" ? f.sexo : "", f.etapa, "Consulta " + vi].filter(Boolean);
  el.innerHTML = `<button class="pt" onclick="go('exp')" title="Cambiar de expediente"><span class="avatar">${esc(initials(name))}</span><span class="pb-txt"><b>${esc(name)}</b><small>${esc(meta.join(" · "))}</small></span></button><div class="pb-mid">${
    f.mot ? `<span class="pb-mot" title="Motivo de consulta"><small>Motivo</small>${esc(f.mot)}</span>` : ""
  }${vitalChips(x)}</div>`;
}

// ---- Assistance panel: docked on the right, stays open until you close it ----
toggleSide = function () {
  let off = !document.body.classList.contains("side-off");
  document.body.classList.toggle("side-off", off);
  document.body.classList.remove("side-open");
  saveSettings({ sideOff: off });
  syncSideBtn();
};
closeDrawers = function () {
  document.body.classList.remove("nav-open");
};
function syncSideBtn() {
  $("sideBtn")?.classList.toggle("on", !document.body.classList.contains("side-off"));
}
applyUiPrefs = function () {
  document.body.classList.remove("nav-off");
  document.body.classList.toggle("side-off", !!settings().sideOff);
  syncSideBtn();
};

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

  // Steps of the current tab
  m.insertAdjacentHTML("afterbegin", stepsHtml());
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
    updateHeaderPatient();
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("main .panel.fold > h2")) {
    e.preventDefault();
    togglePanel(e.target.parentElement);
  }
});
applyHintMode();

// Name, age, sex, stage and reason for visit also show in the header as they are typed.
const HEADER_KEYS = new Set(["nombre", "ap_pat", "ap_mat", "alias", "edad", "fnac", "sexo", "etapa", "mot"]);
const prevSetfDesign = setf;
setf = function (k, v) {
  prevSetfDesign(k, v);
  if (HEADER_KEYS.has(k)) updateHeaderPatient();
};
