// v8: vademecum search, drug cards, interaction alerts.
// Classic script: shares globals with the other js/ files; load order matters (see index.html).
"use strict";
const farmCategories = [...new Set(drugs.map((d) => d[8]))].sort((a, b) => a.localeCompare(b, "es"));
const farmExplicitAliases = {
  "Amoxicilina + ácido clavulánico": ["amoxicilina clavulanato", "amoxicilina con clavulanato", "augmentin"],
  "Trimetoprima + sulfametoxazol": [
    "cotrimoxazol",
    "bactrim",
    "tmp smx",
    "trimetoprim sulfametoxazol",
    "trimetoprima sulfametoxazol",
    "tmp/smx",
  ],
  "Etinilestradiol + levonorgestrel": ["etinilestradiol levonorgestrel", "etinilestradiol con levonorgestrel"],
  "Insulina humana regular": ["humulin r", "actrapid", "insulina regular"],
  Nitroglicerina: ["trinitrato de glicerilo"],
  Metoprolol: ["lopressor", "betaloc"],
  "Sulfato ferroso": ["hierro ferroso"],
  "Ácido acetilsalicílico": ["aspirina", "aas"],
  "Insulina glargina": ["lantus", "basaglar", "toujeo"],
  "Insulina lispro": ["humalog"],
};
const farmAliases = (d) => [
  ...new Set(
    (
      farmExplicitAliases[d[0]] || [
        d[1],
        ...d[1]
          .split(/\s+/)
          .filter(
            (x) => x.length >= 4 && !["insulina", "solucion", "intravenosa", "vitamina", "oral", "topico", "oftalmico"].includes(norm(x)),
          ),
      ]
    )
      .filter(Boolean)
      .map(norm),
  ),
];
matchDrug = function (n) {
  const q = norm(n).trim();
  if (!q) return undefined;
  const exact = drugs.find((d) => norm(d[0]) === q);
  if (exact) return exact;
  const found = drugs.filter((d) => farmAliases(d).includes(q));
  return found.length === 1 ? found[0] : undefined;
};
const farmIndex = "https://medlineplus.gov/spanish/druginfo/meds/index-es.html";
drugCard = function (d) {
  return d
    ? `<div class="alert"><b>${esc(d[0])}</b> · ${esc(d[8])} · ${esc(d[9])}<br><b>Grupo y mecanismo:</b> ${esc(d[2])}<br><b>Indicaciones habituales (no exhaustivas):</b> ${esc(d[3])}<br><b>Contraindicaciones y precauciones seleccionadas:</b> ${esc(d[4])}<br><b>Reacciones adversas seleccionadas:</b> ${esc(d[5])}<br><b>Interacciones seleccionadas:</b> ${esc(d[6])}<br><small>Resumen educativo no validado individualmente. Confirmar principio activo, presentación, vía, dosis, edad, embarazo, lactancia, función renal/hepática y ficha técnica vigente. No indica iniciar, suspender ni ajustar tratamientos.</small><br>${link(d[7] ? "https://medlineplus.gov/spanish/druginfo/meds/" + d[7] + "-es.html" : farmIndex, d[7] ? "MedlinePlus · monografía" : "MedlinePlus · índice A–Z")} · ${link(sources.cima, "AEMPS CIMA · buscar ficha técnica")} · ${link("https://dailymed.nlm.nih.gov/dailymed/", "DailyMed · buscar etiquetado oficial")}</div>`
    : `<p class="note">Sin coincidencia inequívoca. Confirma el nombre y principio activo en el envase o receta. ${link(farmIndex, "MedlinePlus A–Z")} · ${link(sources.cima, "CIMA")}</p>`;
};
suggestMed = function (n) {
  let a = norm(n).trim(),
    el = $("medSuggestions");
  if (!el) return;
  if (!a) {
    el.innerHTML = "";
    return;
  }
  let exact = matchDrug(n);
  let matches = drugs
    .filter((d) => norm(d[0]).includes(a) || farmAliases(d).some((z) => z.includes(a)) || (a.length >= 4 && editDist(a, norm(d[0])) <= 2))
    .sort((a, b) => (a === exact ? -1 : b === exact ? 1 : a[0].localeCompare(b[0], "es")));
  el.innerHTML =
    matches
      .slice(0, 15)
      .map((d) => `<button class="mini" onclick="chooseFarm(${drugs.indexOf(d)})">${esc(d[0])}</button>`)
      .join("") +
    drugCard(exact) +
    (matches.length > 15 ? '<p class="note">Hay más coincidencias; escribe un nombre más específico o abre el vademécum.</p>' : "");
};
function chooseFarm(i) {
  const d = drugs[i];
  if (!d || !$("medName")) return;
  $("medName").value = d[0];
  suggestMed(d[0]);
}
function farmPanel() {
  return (
    heading(
      "Vademécum farmacológico",
      `${drugs.length} entradas de consulta sin conexión · 14 grupos principales inspirados en ATC · resúmenes educativos.`,
    ) +
    panel(
      "Buscar medicamento",
      `<div class="grid"><div><label>Nombre, alias, mecanismo o indicación</label><input id="farmSearch" placeholder="Ej. losartán, diurético, diabetes" oninput="showFarm()"></div><div><label>Grupo anatómico-terapéutico</label><select id="farmGroup" onchange="farmSubOptions();showFarm()"><option value="">Todos</option>${farmCategories.map((k) => `<option>${esc(k)}</option>`).join("")}</select></div><div><label>Subgrupo farmacológico</label><select id="farmSub" onchange="showFarm()"><option value="">Todos</option></select></div></div><p class="note">Organización clínica inspirada en los 14 grupos ATC, no codificación ATC oficial por presentación o vía. Selección educativa, no ranking de prescripción en México. Las fichas no han sido cotejadas individualmente; no usar como única fuente de prescripción. Las alertas son parciales.</p><p>${link("https://www.who.int/tools/atc-ddd-toolkit/atc-classification", "OMS · ATC")} · ${link("https://www.who.int/groups/expert-committee-on-selection-and-Use-of-essential-medicines/essential-medicines-lists", "OMS · medicamentos esenciales")} · ${link("https://www.gob.mx/csg/articulos/acuerdos-por-el-que-se-actualiza-el-compendio-nacional-de-insumos-para-la-salud", "CSG México · Compendio")} · ${link(farmIndex, "MedlinePlus")} · ${link(sources.cima, "CIMA")} · ${link("https://dailymed.nlm.nih.gov/dailymed/", "DailyMed")}</p><details><summary>Cobertura por grupo</summary>${farmCategories.map((g) => `<p>${esc(g)}: <b>${drugs.filter((d) => d[8] === g).length}</b></p>`).join("")}</details><div id="farmList"></div>`,
    )
  );
}
function farmSubOptions() {
  let g = $("farmGroup").value,
    subs = [...new Set(drugs.filter((d) => !g || d[8] === g).map((d) => d[9]))].sort((a, b) => a.localeCompare(b, "es"));
  $("farmSub").innerHTML = '<option value="">Todos</option>' + subs.map((k) => `<option>${esc(k)}</option>`).join("");
}
function showFarm() {
  let q = norm($("farmSearch").value).trim(),
    g = $("farmGroup").value,
    sub = $("farmSub").value;
  const filtered = drugs
    .filter((d) => (!g || d[8] === g) && (!sub || d[9] === sub) && (!q || norm([d[0], d[1], d[2], d[3], d[9]].join(" ")).includes(q)))
    .sort((a, b) => a[0].localeCompare(b[0], "es"));
  $("farmList").innerHTML =
    `<p><b>${filtered.length} resultados</b></p>` +
    filtered
      .map(
        (d) =>
          `<details><summary>${esc(d[0])} · ${esc(d[9])}</summary><p class="note">Alias orientativos: ${esc(farmAliases(d).join(", ")) || "No registrados"}</p>${drugCard(d)}</details>`,
      )
      .join("") +
    (filtered.length ? "" : "<p>No se encontraron coincidencias. Consulta el índice externo; no implica que el medicamento no exista.</p>");
}
const farmOldRender = renderMain;
renderMain = function () {
  farmOldRender();
  if (page === "farm" && $("farmList")) {
    farmSubOptions();
    showFarm();
  }
};
const farmOldAlerts = medAlerts;
medAlerts = function () {
  const a = farmOldAlerts(),
    x = c();
  if (!x) return a;
  const ds = x.meds.map((m) => matchDrug(m.name)).filter(Boolean),
    names = ds.map((d) => d[0]),
    has = (...n) => n.some((k) => names.includes(k)),
    all = (a, b) => has(...a) && has(...b),
    nsa = ["Ibuprofeno", "Naproxeno", "Diclofenaco", "Ketorolaco", "Celecoxib", "Meloxicam", "Indometacina"],
    raas = [
      "Enalapril",
      "Captopril",
      "Losartán",
      "Valsartán",
      "Lisinopril",
      "Ramipril",
      "Irbesartán",
      "Telmisartán",
      "Sacubitrilo + valsartán",
    ],
    antico = ["Warfarina", "Apixabán", "Rivaroxabán", "Enoxaparina", "Dabigatrán", "Heparina no fraccionada", "Fondaparinux"],
    opioids = ["Morfina", "Tramadol", "Fentanilo", "Buprenorfina"];
  if (names.filter((n) => nsa.includes(n)).length > 1)
    a.push("Posible combinación de AINE: verificar duplicidad y riesgo gastrointestinal y renal.");
  if (all(nsa, antico)) a.push("AINE + anticoagulante: posible aumento de sangrado; revisar con el equipo tratante.");
  if (all(raas, ["Espironolactona", "Trimetoprima + sulfametoxazol"]))
    a.push("IECA/ARA-II + espironolactona o trimetoprima: revisar potasio y función renal.");
  if (all(raas, nsa) && has("Furosemida", "Hidroclorotiazida", "Espironolactona"))
    a.push("IECA/ARA-II + diurético + AINE: posible lesión renal aguda; revisar con supervisor.");
  if (all(opioids, ["Clonazepam", "Gabapentina", "Pregabalina"]))
    a.push("Opioide + depresor del SNC: posible sedación y depresión respiratoria. Revisión prioritaria si hay síntomas.");
  if (has("Tramadol") && has("Sertralina", "Fluoxetina", "Escitalopram", "Amitriptilina"))
    a.push("Tramadol + antidepresivo serotoninérgico: revisar riesgo de síndrome serotoninérgico y convulsiones.");
  if (has("Clopidogrel") && has("Omeprazol")) a.push("Clopidogrel + omeprazol: revisar posible disminución de activación de clopidogrel.");
  if (has("Warfarina") && has("Metronidazol", "Amiodarona", "Fluconazol", "Trimetoprima + sulfametoxazol"))
    a.push("Warfarina + medicamento con interacción relevante: revisar INR y riesgo hemorrágico.");
  if (has("Meropenem") && has("Ácido valproico"))
    a.push("Meropenem + valproato: posible disminución marcada de niveles de valproato. Revisión prioritaria.");
  if (x.f.etapa === "Embarazo" && has("Losartán", "Valsartán", "Captopril", "Ácido valproico"))
    a.push(
      "Embarazo y medicamento con restricciones importantes: revisar de inmediato con el equipo tratante; no modificar por cuenta propia.",
    );
  if (names.includes("Amoxicilina") && names.includes("Amoxicilina + ácido clavulánico"))
    a.push("Posible duplicidad de amoxicilina (incluida en la combinación con clavulanato).");
  if (all(["Nitroglicerina", "Dinitrato de isosorbida"], ["Sildenafilo", "Tadalafilo"]))
    a.push("Nitrato + inhibidor PDE5: combinación contraindicada por riesgo de hipotensión grave; revisión inmediata.");
  if (all(["Azatioprina", "Mercaptopurina"], ["Alopurinol", "Febuxostat"]))
    a.push("Interacción importante: inhibidor de xantina oxidasa + tiopurina; riesgo de mielosupresión. Revisar con especialista.");
  if (all(["Meropenem", "Ertapenem", "Imipenem + cilastatina"], ["Ácido valproico"]))
    a.push("Carbapenémico + valproato: posible caída marcada de niveles; revisión prioritaria.");
  if (all(["Fentanilo", "Morfina", "Tramadol", "Buprenorfina"], ["Diazepam", "Lorazepam", "Midazolam", "Clonazepam", "Zolpidem"]))
    a.push("Opioide + sedante: riesgo de depresión respiratoria; revisar monitorización y necesidad.");
  if (all(["Colchicina"], ["Claritromicina", "Ciclosporina"]))
    a.push("Colchicina + inhibidor potente de transporte/metabolismo: riesgo de toxicidad grave; revisar función renal y hepática.");
  if (ds.length < x.meds.length)
    a.push("Hay medicamentos sin identificación inequívoca: no se pueden evaluar sus interacciones con estas reglas locales.");
  return a;
};
