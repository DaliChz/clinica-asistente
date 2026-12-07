// Tablet edition · "PDF del formato": writes everything recorded so far onto the original
// 8-page "Formato Historia Clínica" PDF, so the history can be printed and continued by hand.
// The blank form is NOT part of this app (public repository): the user loads it once from the
// tablet and it is kept in IndexedDB (key "formato"). pdf-lib (MIT) is loaded only when needed.
// Coordinates below are in points from the top-left corner of each 612 x 792 page.
// Text that does not fit in its space is cut with "(ver anexo)" and printed whole on extra
// "Hoja anexa" pages at the end, together with recorded data that has no place on the form.
"use strict";

const FORM_PAGES = 8;
const INK = [0.05, 0.17, 0.55]; // blue, like a pen, so it stands out from the printed form

// ---- Blank form template ----
async function formTemplate() {
  return store.get("formato").catch(() => null);
}
function loadPdfLib() {
  if (window.PDFLib) return Promise.resolve();
  return new Promise((res, rej) => {
    let s = document.createElement("script");
    s.src = "vendor/pdf-lib.min.js";
    s.onload = res;
    s.onerror = () => rej(Error("No se pudo cargar el generador de PDF. Abre la app una vez con internet."));
    document.head.append(s);
  });
}
async function saveFormTemplate(file) {
  if (!file) return false;
  try {
    await loadPdfLib();
    let bytes = new Uint8Array(await file.arrayBuffer()),
      doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true }),
      n = doc.getPageCount(),
      { width, height } = doc.getPage(0).getSize();
    if (n !== FORM_PAGES || Math.round(width) !== 612 || Math.round(height) !== 792) {
      toast(`Ese PDF no parece el formato: tiene ${n} páginas (se esperan ${FORM_PAGES}, tamaño carta).`);
      return false;
    }
    await store.set("formato", bytes);
    toast("Formato guardado en la tablet.");
    return true;
  } catch (e) {
    toast("No se pudo leer el PDF: " + e.message);
    return false;
  }
}
function pickFormTemplate() {
  return new Promise((res) => {
    let i = document.createElement("input");
    i.type = "file";
    i.accept = "application/pdf,.pdf";
    i.onchange = async () => res(await saveFormTemplate(i.files[0]));
    i.click();
  });
}

// ---- Text helpers ----
const txt = (v) =>
  String(v ?? "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
const isBlank = (v) => v === false || v === null || v === undefined || v === 0;
const join = (parts, sep = ". ") =>
  parts
    .map((v) => (isBlank(v) ? "" : txt(v)))
    .filter(Boolean)
    .map((s) => s.replace(/[.;,\s]+$/, ""))
    .join(sep) + (sep === ". " && parts.some((v) => !isBlank(v) && txt(v)) ? "." : "");
const labeled = (pairs) => join(pairs.filter(([, v]) => txt(v)).map(([l, v]) => (l ? l + ": " : "") + txt(v)));
const NEG = /^(niega|negad|negativ|no\b|nunca|ningun|ninguna|sin\b|ausente|no refiere)/i;
const hasPositive = (t) => !!txt(t) && !NEG.test(norm(txt(t)));
const dmy = (iso) => {
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? [m[3], m[2], m[1]] : null;
};
const sexoCorto = (s) => ({ Femenino: "F", Masculino: "M", "Intersexual / otro": "Otro" })[s] || "";

// ---- Filling engine ----
function formWriter(doc, font, bold) {
  const pages = doc.getPages(),
    color = PDFLib.rgb(...INK),
    annex = [],
    safeCache = new Map();
  const safe = (s) =>
    [...String(s)]
      .map((ch) => {
        if (safeCache.has(ch)) return safeCache.get(ch);
        let map = { "₂": "2", "₁": "1", "³": "3", "≥": ">=", "≤": "<=", "→": "->", "←": "<-", "≈": "~", "–": "-", "—": "-", " ": " ", "\t": " " },
          out = ch;
        try {
          font.widthOfTextAtSize(ch, 8);
        } catch {
          out = map[ch] ?? "?";
        }
        safeCache.set(ch, out);
        return out;
      })
      .join("");
  const width = (s, size) => font.widthOfTextAtSize(s, size);
  const draw = (p, s, x, baseline, size) => pages[p].drawText(s, { x, y: 792 - baseline, size, font, color });
  // Wrap a paragraph into lines no wider than w.
  const wrap = (s, w, size) => {
    let out = [];
    for (let para of safe(s).split("\n")) {
      let line = "";
      for (let word of para.split(" ")) {
        while (width(word, size) > w) {
          // very long word: hard cut
          let k = word.length;
          while (k > 1 && width(word.slice(0, k), size) > w) k--;
          if (line) out.push(line), (line = "");
          out.push(word.slice(0, k));
          word = word.slice(k);
        }
        let next = line ? line + " " + word : word;
        if (width(next, size) <= w) line = next;
        else out.push(line), (line = word);
      }
      out.push(line);
    }
    return out.filter((l, i, a) => l || (i > 0 && i < a.length - 1));
  };
  const MORE = " (ver anexo)";
  const cut = (s, w, size) => {
    let words = s.split(" "),
      line = "";
    for (let wd of words) {
      if (width((line ? line + " " : "") + wd + MORE, size) > w) break;
      line = line ? line + " " + wd : wd;
    }
    return line + MORE;
  };
  return {
    annex,
    // One-line blank: x1..x2, word box top y. Shrinks down to 6 pt, then cuts and sends the rest to the annex.
    line(p, x1, x2, top, value, label, { size = 8.5, dy = 7.6 } = {}) {
      let s = safe(txt(value).replace(/\n+/g, "; "));
      if (!s) return;
      let w = x2 - x1;
      for (let z = size; z >= 6; z -= 0.5)
        if (width(s, z) <= w) return draw(p, s, x1, top + dy, z);
      draw(p, cut(s, w, 6), x1, top + dy, 6);
      annex.push([label, txt(value)]);
    },
    // Ruled lines: list of baselines; text wraps from line to line.
    rows(p, baselines, x1, x2, value, label, size = 9) {
      let s = txt(value);
      if (!s) return;
      let w = x2 - x1;
      for (let z = size; z >= 7; z -= 0.5) {
        let ls = wrap(s, w, z);
        if (ls.length <= baselines.length) return ls.forEach((l, i) => draw(p, l, x1, baselines[i], z));
      }
      let ls = wrap(s, w, 7);
      ls = ls.slice(0, baselines.length);
      ls[ls.length - 1] = cut(ls[ls.length - 1], w, 7);
      ls.forEach((l, i) => draw(p, l, x1, baselines[i], 7));
      annex.push([label, s]);
    },
    // Framed box: [x1, top, x2, bottom].
    box(p, [x1, top, x2, bottom], value, label) {
      let s = txt(value);
      if (!s) return;
      for (let z = 9; z >= 7; z -= 0.5) {
        let lead = z * 1.2,
          n = Math.floor((bottom - top - 6) / lead),
          base = Array.from({ length: n }, (_, i) => top + 3 + z + i * lead);
        if (wrap(s, x2 - x1 - 8, z).length <= n || z === 7) return this.rows(p, base, x1 + 4, x2 - 4, s, label, z);
      }
    },
    // Check mark centred on a square: [x, top, w, h].
    check(p, [x, top, w = 7.8, h = 7.7]) {
      let z = Math.min(w, h) + 1.5,
        s = "X";
      draw(p, s, x + w / 2 - width(s, z) / 2, top + h / 2 + z * 0.36, z);
    },
    // Cover a printed placeholder (e.g. the tiny "DD MM AAAA" under a date) before writing over it.
    cover(p, x1, top, x2, bottom) {
      pages[p].drawRectangle({ x: x1, y: 792 - bottom, width: x2 - x1, height: bottom - top, color: PDFLib.rgb(1, 1, 1) });
    },
    text(p, s, x, baseline, size = 8) {
      if (txt(s)) draw(p, safe(txt(s)), x, baseline, size);
    },
    // Extra pages with whatever did not fit or has no place on the form.
    async annexPages(items, title, who) {
      if (!items.length) return;
      let page,
        y = 0,
        z = 9,
        lead = 11.5,
        newPage = () => {
          page = doc.addPage([612, 792]);
          page.drawText(safe(title), { x: 36, y: 792 - 44, size: 13, font: bold, color: PDFLib.rgb(0, 0, 0) });
          page.drawText(safe(who), { x: 36, y: 792 - 60, size: 8.5, font, color: PDFLib.rgb(0.3, 0.3, 0.3) });
          page.drawLine({ start: { x: 36, y: 792 - 66 }, end: { x: 576, y: 792 - 66 }, thickness: 1.2, color: PDFLib.rgb(0, 0, 0) });
          y = 84;
        };
      newPage();
      for (let [label, value] of items) {
        let ls = wrap(txt(value), 530, z);
        if (y + lead * 2 > 756) newPage();
        page.drawText(safe(String(label).toUpperCase()), { x: 36, y: 792 - y, size: 8, font: bold, color: PDFLib.rgb(0, 0, 0) });
        y += lead;
        for (let l of ls) {
          if (y > 756) newPage();
          page.drawText(l, { x: 44, y: 792 - y, size: z, font, color });
          y += lead;
        }
        y += 5;
      }
    },
  };
}

// ---- What the app knows, in the words of the form ----
function rosText(x, system) {
  let present = [],
    neg = [],
    unknown = [];
  for (let s of (ros[system] || "").split("|")) {
    let v = x.ros[system + "|" + s],
      d = x.ros[system + "|" + s + "|detalle"];
    if (v === "Presente") present.push(s + (d ? " (" + d + ")" : ""));
    else if (v === "Negado") neg.push(s + (d ? " (" + d + ")" : ""));
    else if (v === "Desconocido") unknown.push(s);
  }
  return join([present.length && "Refiere: " + present.join("; "), neg.length && "Niega: " + neg.join(", "), unknown.length && "Desconoce: " + unknown.join(", "), x.ros[system + "|nota"]]);
}
function efText(x, region) {
  let e = x.ef[region];
  if (!e) return "";
  let tests = Object.entries(e.tests || {})
    .filter(([, v]) => v && v !== "No explorado")
    .map(([k, v]) => k + ": " + v);
  return join([e.state && e.state !== "No explorado" ? e.state : "", e.note, tests.join("; ")]);
}
function efTest(x, region, name) {
  let v = x.ef[region]?.tests?.[name];
  return v && v !== "No explorado" ? v : "";
}
// Physical exam regions recorded in the app → box on the form. Unlisted regions go to the annex.
const EF_BOX = {
  "Apariencia general y piel": [4, [36, 423, 574, 481]],
  "Piel, pelo y uñas": [4, [36, 423, 574, 481]],
  "Pediátrica / neonatal": [4, [36, 423, 574, 481]],
  Ganglios: [4, [36, 518, 574, 577]],
  "Cráneo y cara": [4, [36, 610, 574, 669]],
  Ojos: [5, [35, 69, 573, 126]],
  Oídos: [5, [36, 161, 574, 218]],
  "Boca, nariz y garganta": [5, [36, 253, 574, 310]],
  "Cuello y tiroides": [5, [36, 343, 574, 400]],
  Mamas: [5, [36, 436, 574, 493]],
  "Tórax y pulmones": [5, [36, 530, 574, 587]],
  Abdomen: [6, [36, 52, 574, 109]],
  "Renal y urinario": [6, [36, 52, 574, 109]],
  Obstétrica: [6, [36, 52, 574, 109]],
  "Cardiovascular y pulsos": [6, [36, 196, 574, 253]],
  "Vascular periférico": [6, [36, 196, 574, 253]],
  "Extremidades y músculo esquelético": [6, [36, 398, 574, 455]],
  "Columna vertebral": [6, [36, 398, 574, 455]],
  Rectal: [6, [36, 676, 574, 733]],
};
function vaccineAntigens(x) {
  const map = {
    hex: ["dif", "tet", "tos", "hb"],
    dpt: ["dif", "tet", "tos"],
    tdap: ["dif", "tet", "tos"],
    td: ["dif", "tet"],
    hb: ["hb"],
    flu: ["flu"],
    pcv: ["neumo"],
    hpv: ["vph"],
    srp: ["sar", "paro"],
    sr: ["sar"],
  };
  let got = new Set(),
    keys = Object.keys(vxInfo).sort((a, b) => b.length - a.length);
  for (let [id, r] of Object.entries(x.vaccination?.records || {})) {
    if (!["Aplicada documentada", "Aplicada referida"].includes(r?.status)) continue;
    let k = keys.find((k) => id.startsWith(k));
    for (let a of map[k] || []) got.add(a);
  }
  return got;
}
function keywordBoxes(text, words) {
  let t = norm(text || ""),
    out = [];
  for (let [w, box] of words) {
    let re = new RegExp("(^|[^a-z])(sin |no |ni )?" + w, "g"),
      m,
      ok = false;
    while ((m = re.exec(t))) if (!m[2]) ok = true;
    if (ok) out.push(box);
  }
  return out;
}

async function buildFormPdf() {
  let x = c(),
    p = patient();
  if (!x) throw Error("Abre primero un expediente.");
  let bytes = await formTemplate();
  if (!bytes) return null;
  await loadPdfLib();
  let doc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true }),
    font = await doc.embedFont(PDFLib.StandardFonts.Helvetica),
    bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold),
    W = formWriter(doc, font, bold),
    f = x.f,
    extra = [];
  const yes = (v) => v === "Sí",
    no = (v) => v === "No",
    sinoBoxes = (pg, si, nob, v) => {
      if (yes(v)) W.check(pg, si);
      else if (no(v)) W.check(pg, nob);
    },
    sinoText = (t) => (!txt(t) ? "" : NEG.test(norm(txt(t))) ? "No" : "Sí");

  // ===== Page 1 =====
  let d = dmy(f.fecha);
  if (d) [485, 506, 529].forEach((xx, i) => W.text(0, d[i], xx, 62, 9));
  let [hIni, hFin] = f.hora_fin ? [f.hora, f.hora_fin] : String(f.hora || "").split(/\s*[\/–-]\s*/);
  W.line(0, 321, 370, 73, hIni, "Hora de inicio", { dy: 8.5, size: 10 });
  W.line(0, 422, 478, 73, hFin, "Hora de fin", { dy: 8.5, size: 10 });
  W.line(0, 305, 576, 93, join([f.servicio, f.cama && "Cama/exp. " + f.cama], " · "), "Servicio", { dy: 8.5, size: 10 });
  W.line(0, 122, 219, 154, f.ap_pat, "Apellido paterno");
  W.line(0, 307, 400, 154, f.ap_mat, "Apellido materno");
  W.line(0, 453, 576, 154, f.nombre, "Nombre(s)");
  let n = dmy(f.fnac);
  if (n) {
    W.cover(0, 130.5, 171, 139, 177.8);
    W.cover(0, 149, 171, 158.5, 177.8);
    W.cover(0, 168.5, 171, 186.5, 177.8);
    [131.5, 149.5, 168].forEach((xx, i) => W.text(0, n[i], xx, 179.5, 8));
  }
  W.line(0, 215, 238, 172, f.edad, "Edad");
  W.line(0, 266, 289, 172, sexoCorto(f.sexo), "Sexo");
  W.line(0, 333, 401, 172, f.religion, "Religión");
  W.line(0, 500, 578, 172, f.lnac, "Lugar de nacimiento");
  W.line(0, 133, 209, 190, f.residencia, "Lugar de residencia");
  W.line(0, 257, 404, 190, f.domicilio, "Domicilio");
  W.line(0, 458, 578, 190, f.ocupacion, "Ocupación");
  W.line(0, 98, 183, 208, f.escolaridad, "Escolaridad");
  W.line(0, 231, 307, 208, f.civil, "Estado civil");
  sinoBoxes(0, [386.3, 208.2, 7, 6.2], [412, 208.3, 7, 6.2], f.discapacidad);
  W.line(0, 484, 578, 208, f.discap_det, "Discapacidad");
  sinoBoxes(0, [116.4, 226.4, 7.1, 6.2], [140.1, 226.4, 7.1, 6.2], f.espanol);
  W.line(0, 296, 382, 226, f.lengua, "Lengua indígena");
  W.line(0, 503, 578, 226, f.otroidioma, "Otro idioma");
  if (["Directo", "Mixto"].includes(f.interrog)) W.check(0, [75.4, 287.3, 9, 8.3]);
  if (["Indirecto", "Mixto"].includes(f.interrog)) W.check(0, [153.2, 287.5, 9, 8.3]);
  W.line(0, 321, 576, 287, f.informante, "Datos del informante");
  W.rows(0, [373, 389.5, 406, 422.8], 40, 572, f.mot, "Motivo de consulta");
  let pa =
    txt(f.redaccion) ||
    join([
      f.pa,
      labeled([
        ["Inicio", f.inicio],
        ["Aparición / antigüedad", f.al_a],
        ["Localización", f.local || f.al_l],
        ["Irradiación", f.al_i],
        ["Carácter", f.caracter || f.al_c],
        ["Intensidad", f.al_int],
        ["Duración y patrón", f.duracion],
        ["Agravantes y atenuantes", f.modifica || f.al_at],
        ["Síntomas asociados", f.asoc],
        ["Principio", f.pe_pr],
        ["Evolución", f.pe_ev || f.evol],
        ["Tratamientos y estudios previos", f.pe_tr],
        ["Estado actual", f.pe_ac],
        ["Impacto", f.impacto],
      ]),
      (x.timeline || []).map((t) => t.when + ": " + t.event).join("; "),
    ]);
  W.rows(0, [494, 510.5, 527, 543.8, 560.3, 577], 40, 572, pa, "Principio y evolución del padecimiento actual");
  // Heredo-familiares: fam_N → [row top, left/right]
  const ahf = [
    [7, 637, 0],
    [6, 649, 0],
    [2, 661, 0],
    [1, 673, 0],
    [4, 685, 0],
    [3, 709, 0],
    [9, 637, 1],
    [0, 649, 1],
    [10, 661, 1],
    [8, 673, 1],
    [5, 685, 1],
    [11, 709, 1],
  ];
  for (let [i, top, side] of ahf) {
    let v = f["fam_" + i],
      det = f["fam_" + i + "_detalle"];
    if (v === "Presente") W.check(0, [side ? 412.4 : 143.7, top - 0.5, side ? 11.1 : 11, 11]);
    let who = v === "Presente" ? det || "Sí" : v === "Negado por informante" ? "Negado" : v === "Desconocido" ? "Desconocido" : "";
    W.line(0, side ? 470 : 201, side ? 576 : 298, top, who, "Heredo-familiares: " + fields.ahf.find((a) => a[0] === "fam_" + i)?.[1]);
  }
  let otrasFam = join([
    ...[12, 13, 14].filter((i) => f["fam_" + i] === "Presente").map((i) => fields.ahf.find((a) => a[0] === "fam_" + i)[1] + ": " + (f["fam_" + i + "_detalle"] || "sí")),
    f.familia,
  ]);
  W.line(0, 155, 576, 721, otrasFam, "Heredo-familiares: otras");
  if (txt(f.famneg)) extra.push(["Heredo-familiares negados / desconocidos", f.famneg]);
  if (txt(f.fam_compos)) extra.push(["Composición familiar y fallecimientos", f.fam_compos]);

  // ===== Page 2 =====
  W.line(1, 108, 290, 66, join([f.alimenta, f.dieta], "; "), "Alimentación");
  if (hasPositive(f.actividad)) W.check(1, [36, 84.4]);
  W.line(1, 172, 263, 84, f.actividad, "Actividad física");
  const nums = (t, re) => (re.exec(norm(t || "")) || [])[1] || "";
  // Smoking / alcohol: structured calculator fields first (v12), text parsing as a fallback.
  let smokes = f.tab_estado ? !/^Nunca/.test(f.tab_estado) : hasPositive(f.tabaco);
  if (smokes) {
    W.check(1, [36, 102.7]);
    W.text(1, f.tab_cig || nums(f.tabaco, /(\d+)\s*(cig|tabaco|al dia|diario)/), 172, 110.5);
    W.text(1, f.tab_anos || nums(f.tabaco, /(\d+)\s*anos/), 323, 110.5);
    if (/Exfumador|pasivo/.test(f.tab_estado || "") || /ex.?fumador|pasivo|dejo|suspendi/i.test(norm(f.tabaco))) W.check(1, [366.5, 103.7]);
  }
  if (txt(f.tabaco)) extra.push(["Tabaquismo", f.tabaco]);
  let drinks = f.alc_estado ? f.alc_estado !== "No consume" : hasPositive(f.alcohol);
  if (drinks) {
    W.check(1, [36, 120.9]);
    let perWeek = +f.alc_num > 0 && +f.alc_freq > 0 ? String(+f.alc_num * +f.alc_freq) : "";
    W.text(1, perWeek || nums(f.alcohol, /(\d+)\s*(copas|cervezas|bebidas|tragos|vasos)/), 172, 128.8);
    W.text(1, f.alc_anos || nums(f.alcohol, /(\d+)\s*anos/), 350, 128.8);
    if (/Exconsumidor|Ocasional/.test(f.alc_estado || "") || /ex.?alcoholic|ocasional|social/i.test(norm(f.alcohol))) W.check(1, [389, 122.2]);
    if (f.alc_bebida) extra.push(["Alcohol · bebida habitual", labeled([["Bebida", f.alc_bebida], ["Bebidas por ocasión", f.alc_num], ["Ocasiones por semana", f.alc_freq]])]);
  }
  if (txt(f.alcohol)) extra.push(["Alcohol", f.alcohol]);
  if (hasPositive(f.sust)) {
    W.check(1, [36, 139.7]);
    W.line(1, 160, 237, 140, f.sust, "Drogadicción");
    W.text(1, nums(f.sust, /(\d+)\s*anos/), 335, 147.6);
    if (/\bex\b|exconsum|dejo|suspendi/i.test(norm(f.sust))) W.check(1, [378.9, 140.8]);
  }
  if (hasPositive(f.alergias)) W.check(1, [36, 158.8]);
  W.line(1, 134, 340, 159, f.alergias, "Alergias");
  W.line(1, 427, 466, 159, /descono/i.test(f.grupo || "") ? "" : f.grupo, "Tipo sanguíneo");
  if (/descono/i.test(f.grupo || "")) W.check(1, [465.5, 159.8]);
  let viv = join([f.vivienda, f.agua], "; "),
    g = (xx, top) => [xx - 0.5, top + 1.8, 6.5, 6.5],
    pick = (value, opts) => opts[value] && W.check(1, opts[value]);
  // Housing: structured boxes (v12) when filled, otherwise keywords in the notes.
  if (f.viv_tenencia || f.viv_material || f.viv_piso || f.viv_serv) {
    pick(f.viv_tenencia, { Propia: g(54, 188), Rentada: g(54, 199), Prestada: g(54, 209), Otro: g(54, 219) });
    pick(f.viv_material, { Concreto: g(232, 188), Ladrillo: g(232, 199), Lámina: g(232, 209), Otro: g(232, 219) });
    pick(f.viv_piso, { Vitropiso: g(419, 188), Cemento: g(419, 199), Tierra: g(419, 209), Otro: g(419, 219) });
    W.line(1, 169, 230, 219, f.viv_tenencia_otro, "Vivienda: otro");
    W.line(1, 350, 415, 219, f.viv_material_otro, "Material: otro");
    W.line(1, 537, 590, 219, f.viv_piso_otro, "Piso: otro");
    for (let sv of String(f.viv_serv || "").split("|")) pick(sv, { Agua: g(54, 249), Luz: g(54, 259), Gas: g(54, 270), Drenaje: g(54, 280), Ninguno: g(54, 290) });
  } else
    for (let b of keywordBoxes(viv, [
      ["propia", g(54, 188)],
      ["rentada", g(54, 199)],
      ["renta", g(54, 199)],
      ["prestada", g(54, 209)],
      ["concreto", g(232, 188)],
      ["ladrillo", g(232, 199)],
      ["lamina", g(232, 209)],
      ["vitropiso", g(419, 188)],
      ["cemento", g(419, 199)],
      ["tierra", g(419, 209)],
      ["agua", g(54, 249)],
      ["luz", g(54, 259)],
      ["electricidad", g(54, 259)],
      ["gas", g(54, 270)],
      ["drenaje", g(54, 280)],
    ]))
      W.check(1, b);
  W.text(1, f.viv_hab || nums(viv, /(\d+)\s*(habitantes|personas|integrantes|convivientes)/), 183, 185);
  if (txt(viv)) extra.push(["Vivienda (notas)", viv]);
  let mas = f.mascotas || "";
  if (f.mas_si || f.mas_tipo) {
    sinoBoxes(1, [255.9, 240.2, 7, 6.2], [279.7, 240.1, 7, 6.2], f.mas_si || (f.mas_tipo ? "Sí" : ""));
    for (let t of String(f.mas_tipo || "").split("|")) pick(t, { Perro: g(183, 249), Gato: g(183, 260), Roedor: g(183, 270), Otro: g(183, 281) });
    W.line(1, 301, 350, 280, f.mas_otro, "Mascotas: otro");
    W.text(1, f.mas_num, 397, 246);
    sinoBoxes(1, [515.3, 239.9, 7, 6.2], [541.4, 240.5, 7, 6.2], f.mas_inmun);
  } else if (txt(mas)) {
    sinoBoxes(1, [255.9, 240.2, 7, 6.2], [279.7, 240.1, 7, 6.2], sinoText(mas));
    for (let b of keywordBoxes(mas, [
      ["perr", g(183, 249)],
      ["gat", g(183, 260)],
      ["roedor", g(183, 270)],
      ["hamster", g(183, 270)],
      ["raton", g(183, 270)],
    ]))
      W.check(1, b);
    W.text(1, nums(mas, /(\d+)\s*(mascota|perro|gato|animal)/), 397, 246);
    if (/vacunad|inmunizad/.test(norm(mas))) W.check(1, /no (estan |esta )?(vacunad|inmunizad)/.test(norm(mas)) ? [541.4, 240.5, 7, 6.2] : [515.3, 239.9, 7, 6.2]);
  }
  if (txt(mas)) extra.push(["Mascotas (notas)", mas]);
  let vxs = vaccineAntigens(x),
    cell = (cx, cy) => [cx - 4, cy - 4, 8, 8];
  for (let [k, b] of [
    ["dif", cell(142, 338)],
    ["hb", cell(225, 338)],
    ["flu", cell(309, 338)],
    ["neumo", cell(403, 338)],
    ["vph", cell(451, 338)],
    ["paro", cell(539, 338)],
    ["sar", cell(225, 350)],
    ["tet", cell(309, 350)],
    ["tos", cell(403, 350)],
  ])
    if (vxs.has(k)) W.check(1, b);
  if (txt(f.vacunas)) extra.push(["Vacunación (notas)", f.vacunas]);
  // Patológicos
  W.line(1, 189, 576, 413, f.infancia, "Enfermedades de la infancia y secuelas");
  for (let [k, top, label] of [
    ["hospital", 437, "Hospitalizaciones previas"],
    ["cirugia", 457, "Intervenciones quirúrgicas"],
    ["transfusion", 477, "Transfusiones sanguíneas"],
    ["trauma", 497, "Traumatismos / fracturas"],
    ["its", 517, "ETS"],
  ]) {
    sinoBoxes(1, [196.5, top + 0.6, 7.9, 7.6], [227.5, top + 0.8, 7.9, 7.6], sinoText(f[k]));
    W.line(1, 384, 578, top, f[k], label);
  }
  W.line(
    1,
    135,
    576,
    537,
    join([
      f.otrosapp,
      f.infecciones && "Infecciones: " + f.infecciones,
      f.saludmental && "Salud mental: " + f.saludmental,
      f.prevmed && "Tamizajes: " + f.prevmed,
    ]),
    "Otros antecedentes patológicos",
  );
  W.line(1, 166, 576, 557, f.cronicas, "Enfermedades actuales");
  W.line(
    1,
    167,
    576,
    577,
    (x.meds || [])
      .map((m) => [m.name, m.dose, m.route, m.freq].filter(Boolean).join(" ") + (m.reason ? " (" + m.reason + ")" : ""))
      .join("; "),
    "Medicamentos actuales",
  );
  // Gineco-obstétricos
  W.line(1, 86, 103, 659, f.g_men, "Menarca");
  sinoBoxes(1, [253.3, 659.9, 7.8, 7.6], [279.8, 659.3, 7.9, 7.7], f.g_reg);
  W.line(1, 334, 370, 659, f.g_interval, "Ritmo");
  W.line(1, 381, 416, 659, f.g_dur, "Ritmo");
  let fum = dmy(f.g_fum);
  if (fum) [450, 465, 481].forEach((xx, i) => W.text(1, fum[i], xx, 667, 6.5));
  if (f.g_dolor === "Presente incapacitante") W.check(1, [185.4, 675.8]);
  let pat = f.g_patron || "";
  if (/Oligo/.test(pat)) W.check(1, [417, 677.2, 6.1, 6.4]);
  if (/abundante/.test(pat)) W.check(1, [498.3, 676.6, 6.1, 6.5]);
  if (/Poli/.test(pat)) W.check(1, [573.5, 676.8, 6.2, 6.5]);
  W.line(1, 62, 78, 698, f.g_ivsa, "IVSA");
  W.line(1, 247, 263, 698, f.g_parejas, "Parejas sexuales");
  [
    ["g_g", 283],
    ["g_p", 307],
    ["g_a", 331],
    ["g_c", 354],
  ].forEach(([k, xx]) => W.line(1, xx, xx + 14, 698, f[k], k));
  let pap = dmy(f.g_pap);
  if (pap) [540, 553, 564].forEach((xx, i) => W.text(1, i === 2 ? pap[2].slice(2) : pap[i], xx, 706, 6));
  W.line(1, 96, 145, 720, f.g_papres, "Resultado de citología");
  W.line(1, 321, 576, 720, f.g_plan, "Método de planificación familiar");
  for (let [k, l] of [
    ["g_flujo", "Características del sangrado"],
    ["g_meno", "Menopausia"],
    ["g_comp", "Complicaciones obstétricas"],
    ["menstrual", "Antecedentes menstruales (notas)"],
    ["obst", "Antecedentes obstétricos (notas)"],
    ["sexual", "Historia sexual"],
    ["prevencion", "Otros tamizajes reproductivos"],
    ["andro", "Antecedentes andrológicos / urológicos"],
    ["perinatal", "Antecedentes perinatales"],
    ["desarrollo", "Crecimiento y desarrollo"],
    ["geria", "Valoración geriátrica"],
    ["embarazo", "Embarazo actual"],
  ])
    if (txt(f[k])) extra.push([l, f[k]]);

  // ===== Pages 3–5: interrogatorio por aparatos y sistemas =====
  const rosLines = {
    2: [
      [78.5, 95.1, 111.6, 128.3],
      [159.9, 176.4, 193.0, 209.7],
      [241.2, 257.8, 274.4, 291.0],
      [322.5, 339.2, 355.7, 372.4],
      [409.5, 426.2, 442.8, 459.4],
      [496.5, 513.2, 529.8, 546.3],
      [583.5, 600.2, 616.8, 633.3],
      [669.5, 686.0, 702.6, 719.3],
    ],
    3: [
      [72.7, 89.3, 105.9, 122.5],
      [160.1, 176.7, 193.3, 209.9],
      [247.5, 264.1, 280.7, 297.3],
      [344.8, 361.5, 378.0, 394.6],
      [432.3, 448.9, 465.4, 482.1],
      [547.5, 564.1, 580.8, 597.3],
      [662.7, 679.4, 696.0, 712.7],
    ],
    4: [
      [74.3, 91.0, 107.5, 124.2],
      [161.8, 178.3, 194.9, 211.6],
      [249.1, 265.7, 282.4, 299.0],
    ],
  };
  const rosOrder = {
    2: ["Estado general", "Piel y tegumentos", "Hematológico / linfático", "Neurológico", "Ojos", "Oídos", "Nariz y garganta", "Dental / boca"],
    3: ["Mamas", "Respiratorio", "Cardiovascular", "Gastrointestinal", "Urinario", "Genital / reproductor", "Músculo esquelético"],
    4: ["Endocrino", "Psiquiátrico", "Otros"],
  };
  for (let pg of [2, 3, 4])
    rosOrder[pg].forEach((sys, i) =>
      W.rows(
        pg,
        rosLines[pg][i].slice(1).map((y) => y - 3.5),
        40,
        572,
        rosText(x, sys),
        "Interrogatorio · " + sys,
      ),
    );

  // ===== Page 5: exploración física =====
  let v = x.v || {};
  W.line(4, 163, 198, 347, v.fc, "FC");
  W.line(4, 252, 287, 347, v.fr, "FR");
  W.line(4, 342, 382, 347, v.pas && v.pad ? v.pas + "/" + v.pad : v.pas || "", "PA");
  W.line(4, 501, 536, 347, v.temp, "Temperatura");
  W.line(4, 70, 100, 367, v.peso, "Peso");
  W.line(4, 181, 226, 367, v.talla, "Estatura");
  let imc = +v.peso > 0 && +v.talla > 0 ? (v.peso / (v.talla / 100) ** 2).toFixed(1) : "";
  W.line(4, 277, 312, 367, imc, "IMC");
  if (v.spo || v.cintura) extra.push(["Otros signos vitales", labeled([["SpO2 (%)", v.spo], ["Cintura (cm)", v.cintura]])]);
  // Boxes: several app regions can share one box on the form.
  let boxes = new Map();
  for (let r of Object.keys(x.ef || {})) {
    let t = efText(x, r);
    if (!t) continue;
    let target = EF_BOX[r];
    if (r === "Genitales") target = f.sexo === "Femenino" ? [6, [36, 584, 574, 641]] : [6, [36, 509, 574, 566]];
    if (!target) {
      extra.push(["Exploración · " + r, t]);
      continue;
    }
    let key = target[0] + ":" + target[1].join(",");
    if (!boxes.has(key)) boxes.set(key, { target, parts: [] });
    boxes.get(key).parts.push([r, t]);
  }
  for (let { target, parts } of boxes.values())
    W.box(target[0], target[1], parts.length > 1 ? parts.map(([r, t]) => r + ": " + t).join("\n") : parts[0][1], "Exploración · " + parts.map((a) => a[0]).join(" / "));
  // Page 6 lines under the chest box
  W.line(5, 169, 216, 625, v.fr, "Frecuencia respiratoria");
  W.line(5, 461, 576, 644, efTest(x, "Tórax y pulmones", "Inspección, expansión y percusión pulmonar"), "Sonoridad a la percusión");
  W.line(5, 111, 576, 663, efTest(x, "Tórax y pulmones", "Auscultación pulmonar"), "Auscultación");
  // Page 7
  let abd = norm(efText(x, "Abdomen"));
  let ri = /(ruidos|peristalsis)[^.]*?(normal|aumentad|disminuid|ausente)/.exec(abd)?.[2];
  if (ri) W.check(6, { normal: [198.4, 127.9, 9, 8.3], aumentad: [282, 127.7, 9, 8.3], disminuid: [361.9, 128.1, 9, 8.3], ausente: [430.5, 128.5, 9, 8.3] }[ri]);
  W.line(6, 244, 322, 275, efTest(x, "Cardiovascular y pulsos", "Presión venosa yugular"), "Venas del cuello");
  W.line(6, 458, 576, 275, efTest(x, "Cardiovascular y pulsos", "Auscultación cardiaca"), "Galope, soplo");

  // ===== Page 8 =====
  const p8 = [
    [74.3, 91.0, 107.5, 124.1, 140.8],
    [198.7, 215.3, 232.0, 248.5, 265.2],
    [304.0, 320.6, 337.3, 353.8, 370.5],
    [409.3, 425.8, 442.5, 459.1, 475.6],
    [514.5, 531.1, 547.8, 564.3, 580.9],
    [619.8, 636.3, 652.9, 669.6, 686.1],
  ].map((a) => a.slice(1).map((y) => y - 3.5));
  W.rows(7, p8[0], 40, 572, f.otrosprof, "Información de otros profesionales");
  W.rows(
    7,
    p8[1],
    40,
    572,
    join([f.labs, (x.labs || []).map((r) => r.filter(Boolean).join(" ")).join("; "), f.gab && "Gabinete: " + f.gab, f.tratprev && "Terapéutica empleada: " + f.tratprev]),
    "Resultados de laboratorio, gabinete y terapéutica",
  );
  W.rows(
    7,
    p8[2],
    40,
    572,
    join([f.dx, f.problemas && "Problemas: " + f.problemas, f.sindromes && "Síndromes: " + f.sindromes]),
    "Diagnóstico / problemas clínicos",
  );
  W.rows(7, p8[3], 40, 572, f.pron, "Pronóstico y función de vida");
  W.rows(7, p8[4], 40, 572, f.plan, "Plan de estudios");
  W.rows(7, p8[5], 40, 572, join([f.manejo, f.seguimiento && "Seguimiento: " + f.seguimiento]), "Indicaciones terapéuticas y de manejo");
  if (txt(f.diferenciales)) extra.push(["Diagnósticos diferenciales", f.diferenciales]);

  // ===== Data with no place on the form =====
  for (let [k, l] of [
    ["telefono", "Teléfono / contacto"],
    ["idioma", "Comunicación"],
    ["contexto", "Cultura, creencias y contexto"],
    ["higiene", "Higiene"],
    ["suenio", "Sueño y descanso"],
    ["ocupacional", "Riesgos laborales y exposiciones"],
    ["social", "Apoyo y acceso a servicios"],
  ])
    if (txt(f[k])) extra.push([l, f[k]]);
  if (txt(f.autor)) extra.push(["Elaboró", f.autor]);

  let who = join([fullName(f) || p.code, f.edad && f.edad + " años", f.fecha && "Fecha: " + f.fecha], " · ");
  await W.annexPages(
    [...W.annex.map(([l, t]) => [l + " (continuación)", t]), ...extra],
    "HOJA ANEXA · CONTINUACIÓN DE LA HISTORIA CLÍNICA",
    who,
  );
  return { bytes: await doc.save(), name: safeFileName("Historia clinica - " + (fullName(f) || p.code) + (f.fecha ? " - " + f.fecha : "")) + ".pdf", annex: W.annex.length + extra.length };
}
function safeFileName(s) {
  return String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ._-]/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

// ---- Button: generate, then offer share (Drive, WhatsApp, print apps) or download ----
let formPdf = null;
async function printForm() {
  if (!c()) return toast("Abre primero un expediente.");
  if (!(await formTemplate())) {
    if (!confirm("Primero elige el PDF en blanco «Formato Historia Clínica» (solo se pide una vez; se guarda en la tablet).")) return;
    if (!(await pickFormTemplate())) return;
  }
  toast("Generando PDF…");
  try {
    await saveNow();
    formPdf = await buildFormPdf();
    if (!formPdf) return;
    showFormSheet();
  } catch (e) {
    console.error(e);
    toast("No se pudo generar el PDF: " + e.message);
  }
}
function showFormSheet() {
  closeFormSheet();
  let d = document.createElement("div");
  d.id = "formSheet";
  d.innerHTML = `<div class="panel"><h2>PDF listo</h2><p>${esc(formPdf.name)}</p><p class="note">${
    formPdf.annex ? "Incluye hoja anexa con lo que no cupo en el formato." : "Todo cupo en el formato."
  } Lo que falta queda en blanco para completarlo a mano.</p><div class="row"><button class="primary" onclick="shareFormPdf()">Compartir / Guardar en Drive</button><button onclick="downloadFormPdf()">Descargar</button><button onclick="closeFormSheet()">Cerrar</button></div></div>`;
  d.onclick = (e) => e.target === d && closeFormSheet();
  document.body.append(d);
}
function closeFormSheet() {
  $("formSheet")?.remove();
}
async function shareFormPdf() {
  let file = new File([formPdf.bytes], formPdf.name, { type: "application/pdf" });
  if (navigator.canShare?.({ files: [file] }))
    try {
      await navigator.share({ files: [file], title: formPdf.name });
      return closeFormSheet();
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  downloadFormPdf();
}
function downloadFormPdf() {
  dl(new Blob([formPdf.bytes], { type: "application/pdf" }), formPdf.name);
  toast("Descargado. Ábrelo desde las descargas para imprimirlo.");
  closeFormSheet();
}

// ---- Configuración: manage the stored blank form ----
async function formTemplateStatus() {
  let el = $("cfgForm");
  if (el) el.textContent = (await formTemplate()) ? "Formato cargado en esta tablet." : "Aún no se ha cargado el formato.";
}
const prevRenderForm = renderMain;
renderMain = function () {
  prevRenderForm();
  if (page === "config") {
    [...$("main").querySelectorAll(".panel")]
      .pop()
      ?.insertAdjacentHTML(
        "beforebegin",
        panel(
          "PDF del formato de historia clínica",
          `<p>El botón <b>PDF</b> de arriba llena el formato original de 8 páginas con lo registrado hasta ese momento; lo que falte queda en blanco para seguir a mano.</p><p id="cfgForm" class="note"></p><div class="row"><button onclick="pickFormTemplate().then(formTemplateStatus)">Elegir o cambiar el PDF en blanco</button><button class="primary" onclick="printForm()">Generar PDF del expediente abierto</button></div>`,
        ),
      );
    formTemplateStatus();
  }
  if (page === "export" && c())
    $("main").querySelector(".panel")?.insertAdjacentHTML(
      "beforebegin",
      panel("Formato de historia clínica (PDF)", `<p>Genera el formato oficial de 8 páginas lleno con lo registrado hasta ahora.</p><button class="primary" onclick="printForm()">Generar PDF del formato</button>`),
    );
};
