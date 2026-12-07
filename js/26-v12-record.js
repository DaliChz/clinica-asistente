// v12 (tablet) · record changes requested after the first trial:
// life stage from age, one-tap / automatic terminology, more colloquial terms, fewer duplicate panels,
// smoking and alcohol calculators in No patológicos, housing and pets as on the printed form,
// quick vaccine check-boxes, content suggestions per field, clearer maneuver guide.
// Hidden fields keep their data: it is shown under "Datos anteriores conservados" and still exported.
"use strict";

// ---- 1. Life stage follows age (still editable: e.g. "Embarazo" is never overwritten) ----
function stageFromAge(f) {
  let days = f.fnac ? (Date.now() - new Date(f.fnac + "T00:00")) / 864e5 : NaN,
    y = parseFloat(f.edad);
  if (days >= 0 && days < 28) return "Recién nacido";
  if (!(y >= 0)) return "";
  if (y < 28 / 365) return "Recién nacido";
  if (y < 10) return "Pediatría";
  if (y < 20) return "Adolescente";
  return y < 60 ? "Adulto" : "Adulto mayor";
}
function autoStage() {
  let f = c()?.f;
  if (!f || f.etapa === "Embarazo") return;
  let e = stageFromAge(f);
  if (e && e !== f.etapa) {
    f.etapa = e;
    persist();
    if ($("f_etapa")) $("f_etapa").value = e;
  }
}
const prevSetfStage = setf;
setf = function (k, v) {
  prevSetfStage(k, v);
  if (k === "fnac" || k === "edad") autoStage();
};
changeLabel("ficha", "etapa", "Etapa vital (se calcula con la edad; puedes cambiarla)");
changeLabel("ficha", "edad", "Edad (se calcula con la fecha de nacimiento)");

// ---- 2–3. Terminology: many more colloquial phrases, tap to change, optional automatic change ----
terms.push(
  ...[
    ["me falta el aire", "disnea"],
    ["me ahogo", "disnea"],
    ["se ahoga", "disnea"],
    ["me canso al caminar", "disnea de esfuerzo"],
    ["despierta ahogado", "disnea paroxística nocturna"],
    ["dolor de pecho", "dolor torácico"],
    ["dolor en el pecho", "dolor torácico"],
    ["opresion en el pecho", "dolor torácico opresivo"],
    ["se me acelera el corazon", "palpitaciones"],
    ["corazon acelerado", "palpitaciones"],
    ["siento el corazon", "palpitaciones"],
    ["me duele la cabeza", "cefalea"],
    ["dolor de panza", "dolor abdominal"],
    ["me duele la panza", "dolor abdominal"],
    ["dolor de estomago", "dolor abdominal"],
    ["me duele el estomago", "dolor abdominal"],
    ["dolor en la boca del estomago", "epigastralgia"],
    ["ardor en el estomago", "epigastralgia urente"],
    ["agruras", "pirosis"],
    ["acidez", "pirosis"],
    ["basca", "náusea"],
    ["bascas", "náuseas"],
    ["ganas de vomitar", "náusea"],
    ["vomito", "vómito"],
    ["estomago inflamado", "distensión abdominal"],
    ["panza inflamada", "distensión abdominal"],
    ["gases", "flatulencia"],
    ["eructos", "eructos (eructación)"],
    ["chorro", "diarrea"],
    ["chorrillo", "diarrea"],
    ["asientos liquidos", "evacuaciones diarreicas"],
    ["evacuaciones liquidas", "evacuaciones diarreicas"],
    ["estrenido", "estreñimiento"],
    ["no puedo ir al bano", "estreñimiento"],
    ["sangre en el popo", "hematoquecia"],
    ["popo negra", "posible melena"],
    ["heces blancas", "acolia"],
    ["popo blanca", "acolia"],
    ["orina oscura", "coluria"],
    ["orina color coca", "coluria"],
    ["piel amarilla", "ictericia"],
    ["no tengo hambre", "hiporexia"],
    ["falta de apetito", "hiporexia"],
    ["poco apetito", "hiporexia"],
    ["bajo de peso", "pérdida de peso"],
    ["baje de peso", "pérdida de peso"],
    ["cansancio", "astenia"],
    ["me siento cansado", "astenia"],
    ["me siento cansada", "astenia"],
    ["sin fuerzas", "adinamia"],
    ["calentura", "fiebre"],
    ["temperatura alta", "fiebre"],
    ["escalofrios", "escalofríos"],
    ["sudores en la noche", "diaforesis nocturna"],
    ["sudoracion nocturna", "diaforesis nocturna"],
    ["bochornos", "sofocos"],
    ["calores", "sofocos"],
    ["mareo", "mareo (precisar vértigo, presíncope o inestabilidad)"],
    ["desmayo", "síncope"],
    ["se desmayo", "síncope"],
    ["perdio el conocimiento", "pérdida del estado de alerta"],
    ["ataques", "crisis convulsivas (confirmar)"],
    ["temblor", "temblor"],
    ["se me duermen las manos", "parestesias en manos"],
    ["se me duermen los pies", "parestesias en pies"],
    ["hormigueo", "parestesias"],
    ["entumecimiento", "hipoestesia"],
    ["adormecimiento", "hipoestesia"],
    ["vision borrosa", "visión borrosa"],
    ["veo borroso", "visión borrosa"],
    ["se me nubla la vista", "visión borrosa"],
    ["veo doble", "diplopía"],
    ["ojos rojos", "hiperemia conjuntival"],
    ["lagañas", "secreción ocular"],
    ["no oigo bien", "hipoacusia"],
    ["zumbido", "acúfeno"],
    ["dolor de oido", "otalgia"],
    ["nariz tapada", "obstrucción nasal"],
    ["moco", "rinorrea"],
    ["mocos", "rinorrea"],
    ["dolor de garganta", "faringodinia"],
    ["dolor de muela", "odontalgia"],
    ["dolor de muelas", "odontalgia"],
    ["llagas en la boca", "úlceras orales"],
    ["sangrado de encias", "gingivorragia"],
    ["tos con flemas", "tos productiva"],
    ["flemas", "expectoración"],
    ["tos seca", "tos no productiva"],
    ["escupe sangre", "hemoptisis"],
    ["silbido en el pecho", "sibilancias"],
    ["chiflido en el pecho", "sibilancias"],
    ["pies hinchados", "edema de miembros inferiores"],
    ["se me hinchan los pies", "edema de miembros inferiores"],
    ["piernas hinchadas", "edema de miembros inferiores"],
    ["hinchazon", "edema"],
    ["moretones", "equimosis"],
    ["puntitos rojos", "petequias"],
    ["ronchas", "habones (urticaria)"],
    ["se me cae el pelo", "alopecia"],
    ["labios morados", "cianosis peribucal"],
    ["piel palida", "palidez"],
    ["bolitas en el cuello", "adenopatías cervicales"],
    ["ganglios inflamados", "adenopatías"],
    ["dolor de espalda", "dorsalgia / lumbalgia (precisar nivel)"],
    ["dolor de cintura", "lumbalgia"],
    ["dolor de rodilla", "gonalgia"],
    ["dolor de hombro", "omalgia"],
    ["dolor de cuello", "cervicalgia"],
    ["dolor de huesos", "ostealgia"],
    ["dolor de cadera", "coxalgia"],
    ["calambres", "calambres musculares"],
    ["rigidez en la manana", "rigidez matutina"],
    ["ardor al orinar", "disuria"],
    ["orino mucho", "poliuria (precisar volumen o frecuencia)"],
    ["orina a cada rato", "polaquiuria"],
    ["ganas de orinar a cada rato", "polaquiuria"],
    ["se levanta a orinar", "nocturia"],
    ["se le sale la orina", "incontinencia urinaria"],
    ["no aguanta la orina", "urgencia urinaria"],
    ["chorro debil", "disminución de la fuerza del chorro urinario"],
    ["pujo", "tenesmo"],
    ["dolor al tener relaciones", "dispareunia"],
    ["flujo vaginal", "leucorrea"],
    ["no le baja la regla", "amenorrea"],
    ["regla abundante", "hipermenorrea"],
    ["sangrado entre reglas", "metrorragia"],
    ["dolor de regla", "dismenorrea"],
    ["mucha sed", "polidipsia"],
    ["mucha hambre", "polifagia"],
    ["no puedo dormir", "insomnio"],
    ["no duermo", "insomnio"],
    ["nervios", "ansiedad"],
    ["tristeza", "ánimo deprimido"],
    ["se le olvidan las cosas", "alteración de la memoria"],
    ["presion alta", "hipertensión arterial"],
    ["presion baja", "hipotensión arterial"],
    ["azucar alta", "hiperglucemia / diabetes mellitus (confirmar diagnóstico)"],
    ["diabetes", "diabetes mellitus"],
    ["embolia", "enfermedad vascular cerebral (confirmar tipo)"],
    ["derrame cerebral", "enfermedad vascular cerebral hemorrágica (confirmar)"],
    ["infarto", "infarto agudo de miocardio (confirmar)"],
    ["piedras en el rinon", "litiasis renal"],
    ["piedras en la vesicula", "colelitiasis"],
    ["reflujo", "enfermedad por reflujo gastroesofágico (confirmar)"],
  ].map(([a, b]) => [norm(a), b]),
);
const termText = (b) =>
  b
    .split(" (")[0]
    .split(";")[0]
    .split(" / ")[0]
    .replace(/,\s.*$/, "")
    .trim();
function phraseRegex(a) {
  let body = norm(a)
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[aeioun]/g, (ch) => accentClass[ch]))
    .join("\\s+");
  return new RegExp("(?<![\\p{L}\\p{N}])" + body + "(?![\\p{L}\\p{N}])", "giu");
}
function replaceTerm(value, a, b) {
  let to = termText(b);
  return value.replace(phraseRegex(a), (m) => (/^\p{Lu}/u.test(m) ? to[0].toUpperCase() : to[0].toLowerCase()) + to.slice(1));
}
function setFieldValue(el, v) {
  el.value = v;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}
// Fields kept in the patient's own words are never changed automatically (only on tap).
const ownWords = new Set(["f_mot"]);
termBox = function (el, changed) {
  let d = el.nextElementSibling;
  if (!d?.classList.contains("inline-terms")) {
    d = document.createElement("div");
    d.className = "inline-terms";
    d.setAttribute("aria-live", "polite");
    el.after(d);
  }
  let hits = localTermHits(el.value),
    auto = settings().autoTerms !== false;
  d.hidden = !hits.length && !changed;
  if (d.hidden) return (d.innerHTML = "");
  d.innerHTML =
    (changed
      ? `<div class="term-done">Cambiado: ${changed.map(([a, b]) => `«${esc(a)}» → <b>${esc(termText(b))}</b>`).join(", ")} <button class="mini" data-undo>Deshacer</button></div>`
      : "") +
    (hits.length
      ? "<strong>Terminología sugerida para este campo</strong>" +
        hits
          .map(
            ([a, b], i) => `<div class="term-row"><span>«${esc(a)}» → <b>${esc(b)}</b></span><button class="mini" data-i="${i}">Cambiar</button></div>`,
          )
          .join("") +
        (hits.length > 1 ? `<button class="mini" data-all>Cambiar todas</button>` : "")
      : "") +
    `<label class="term-auto"><input type="checkbox" ${auto ? "checked" : ""} data-auto> Cambiar automáticamente al salir del campo${ownWords.has(el.id) ? " (este campo conserva las palabras del paciente: solo al tocar)" : ""}</label><small>Confirma significado, negación y contexto.</small>`;
  d.querySelectorAll("[data-i]").forEach(
    (b) =>
      (b.onclick = () => {
        let [a, t] = hits[+b.dataset.i];
        setFieldValue(el, replaceTerm(el.value, a, t));
        termBox(el);
      }),
  );
  let all = d.querySelector("[data-all]");
  if (all) all.onclick = () => applyAllTerms(el);
  d.querySelector("[data-auto]").onchange = (e) => saveSettings({ autoTerms: e.target.checked });
  let undo = d.querySelector("[data-undo]");
  if (undo)
    undo.onclick = () => {
      setFieldValue(el, el.dataset.before || el.value);
      termBox(el);
    };
};
function applyAllTerms(el) {
  let hits = localTermHits(el.value);
  if (!hits.length) return;
  el.dataset.before = el.value;
  let v = el.value;
  for (let [a, b] of hits) v = replaceTerm(v, a, b);
  setFieldValue(el, v);
  termBox(el, hits);
}
$("main").addEventListener("change", (e) => {
  let el = e.target;
  if (!isClinicalText(el) || ownWords.has(el.id) || settings().autoTerms === false) return;
  applyAllTerms(el);
});

// ---- 6. No separate "Semiología adicional": suggestions inside the narration instead ----
interviewLegacy.motivo.push("duracion", "asoc", "impacto");
hideFields("motivo", ["duracion", "asoc", "impacto"]);
groups2.motivo = groups2.motivo.map(([t, ks]) => [/^Semiología adicional/.test(t) ? "Redacción clínica" : t, ks]);
const narrationHints = [
  ["Duración, frecuencia y patrón", "¿Cuánto dura cada episodio, cada cuánto aparece y si es continuo o intermitente?"],
  ["Síntomas acompañantes", "¿Qué otras molestias aparecen antes, durante o después? Registra también los negativos pertinentes."],
  ["Impacto y preocupación", "¿Qué actividades dejó de hacer? ¿Qué es lo que más le preocupa?"],
];
const prevRefreshPepa = refreshPepa;
refreshPepa = function () {
  prevRefreshPepa();
  let box = $("pepaInline");
  if (!box) return;
  box.insertAdjacentHTML(
    "beforeend",
    `<strong style="display:block;margin-top:10px">Sugerencias para completar la narración</strong><p class="note">Si el paciente no lo mencionó, pregúntalo y agrégalo al relato o a la PEPA.</p>${narrationHints
      .map(([l, q]) => `<div><b>${esc(l)}:</b> ${esc(q)}</div>`)
      .join("")}`,
  );
};

// ---- 8. No "Panorama familiar": the disease list is enough ----
interviewLegacy.ahf = ["fam_compos", "familia", "famneg"];
hideFields("ahf", interviewLegacy.ahf);

// ---- 9 & 11. No patológicos: calculators and the printed form's housing / pets boxes ----
for (const a of [
  ["tab_estado", "Tabaquismo", "select", "Nunca ha fumado|Fumador actual|Exfumador|Fumador pasivo"],
  ["tab_cig", "Cigarrillos al día", "number"],
  ["tab_anos", "Años fumando", "number"],
  ["alc_estado", "Consumo de alcohol", "select", "No consume|Ocasional|Actual|Exconsumidor"],
  ["alc_bebida", "Bebida habitual", "select", "Cerveza 355 mL|Caguama 940 mL|Vino (copa 150 mL)|Destilado (caballito o copa 45 mL)|Pulque (vaso 250 mL)"],
  ["alc_num", "Bebidas por ocasión", "number"],
  ["alc_freq", "Ocasiones por semana", "number"],
  ["alc_anos", "Años de consumo", "number"],
  ["viv_tenencia", "Vivienda", "select", "Propia|Rentada|Prestada|Otro"],
  ["viv_tenencia_otro", "Vivienda: otro (especifique)", "text"],
  ["viv_material", "Material", "select", "Concreto|Ladrillo|Lámina|Otro"],
  ["viv_material_otro", "Material: otro (especifique)", "text"],
  ["viv_piso", "Piso", "select", "Vitropiso|Cemento|Tierra|Otro"],
  ["viv_piso_otro", "Piso: otro (especifique)", "text"],
  ["viv_hab", "Número de habitantes", "number"],
  ["viv_serv", "Servicios básicos", "multi", "Agua|Luz|Gas|Drenaje|Ninguno"],
  ["mas_si", "Mascotas", "select", "Sí|No"],
  ["mas_tipo", "Tipo de mascotas", "multi", "Perro|Gato|Roedor|Otro"],
  ["mas_otro", "Mascotas: otro (especifique)", "text"],
  ["mas_num", "Número de mascotas", "number"],
  ["mas_inmun", "Mascotas inmunizadas", "select", "Sí|No"],
])
  fields.apnp.push(a);
for (const k of ["tabaco", "alcohol", "sust", "mascotas"]) {
  let f = fields.apnp.find((x) => x[0] === k);
  if (f) f[2] = "area";
}
changeLabel("apnp", "tabaco", "Notas de tabaquismo (vapeo, periodos, intentos de dejarlo)");
changeLabel("apnp", "alcohol", "Notas de alcohol (episodios intensivos, consecuencias)");
changeLabel("apnp", "vivienda", "Notas de vivienda (convivientes, agua y saneamiento)");
changeLabel("apnp", "mascotas", "Notas sobre animales y exposiciones");
(() => {
  let plan = [];
  for (let [t, ks] of groups2.apnp) {
    if (/^Hábitos/.test(t)) {
      plan.push([t, ks.filter((k) => !["tabaco", "alcohol", "sust"].includes(k))]);
      plan.push(["Tabaquismo · índice tabáquico", ["tab_estado", "tab_cig", "tab_anos", "tabaco"]]);
      plan.push(["Alcohol · bebidas estándar", ["alc_estado", "alc_bebida", "alc_num", "alc_freq", "alc_anos", "alcohol"]]);
      plan.push(["Otras sustancias", ["sust"]]);
    } else if (/^Vivienda/.test(t)) {
      plan.push([
        "Vivienda (como en el formato)",
        ["viv_tenencia", "viv_tenencia_otro", "viv_material", "viv_material_otro", "viv_piso", "viv_piso_otro", "viv_hab", "viv_serv", "vivienda"],
      ]);
      plan.push(["Mascotas", ["mas_si", "mas_tipo", "mas_otro", "mas_num", "mas_inmun", "mascotas"]]);
      plan.push(["Exposiciones", ks.filter((k) => !["vivienda", "mascotas"].includes(k))]);
    } else plan.push([t, ks]);
  }
  groups2.apnp = plan.filter(([, ks]) => ks.length);
})();
// Grams of ethanol per drink: volume × alcohol % × 0.789 g/mL.
const drinkGrams = {
  "Cerveza 355 mL": 355 * 0.045 * 0.789,
  "Caguama 940 mL": 940 * 0.045 * 0.789,
  "Vino (copa 150 mL)": 150 * 0.12 * 0.789,
  "Destilado (caballito o copa 45 mL)": 45 * 0.38 * 0.789,
  "Pulque (vaso 250 mL)": 250 * 0.05 * 0.789,
};
function smokingResult(f) {
  let cig = +f.tab_cig,
    y = +f.tab_anos;
  if (!(cig > 0 && y > 0)) return "Escribe cigarrillos al día y años para calcular el índice tabáquico.";
  let it = (cig * y) / 20;
  return `<b>Índice tabáquico: ${it.toFixed(1)} paquetes-año</b> (cigarrillos/día × años ÷ 20). ${
    it >= 20 ? "≥20 paquetes-año: cumple el criterio de consumo para tamizaje de cáncer pulmonar (USPSTF: 50–80 años, fuma o dejó hace ≤15 años). " : ""
  }${it >= 10 ? "≥10 paquetes-año: exposición relevante para EPOC; correlaciona con síntomas respiratorios. " : ""}Si el consumo cambió con los años, suma cada periodo.`;
}
function alcoholResult(f) {
  let g = drinkGrams[f.alc_bebida],
    n = +f.alc_num,
    w = +f.alc_freq;
  if (!(g && n > 0)) return "Elige la bebida habitual y cuántas toma por ocasión.";
  let occ = g * n,
    std = occ / 13,
    week = w > 0 ? occ * w : null;
  return `<b>${occ.toFixed(0)} g de etanol por ocasión ≈ ${std.toFixed(1)} bebidas estándar</b> (1 bebida estándar en México = 13 g, NOM-047-SSA2-2015)${
    week ? `; <b>${week.toFixed(0)} g por semana ≈ ${(week / 13).toFixed(1)} bebidas estándar</b>` : ""
  }. ${std >= 4 ? "4 o más bebidas en una ocasión (mujeres) o 5 o más (hombres) corresponde a consumo intenso episódico; explora frecuencia, consecuencias y AUDIT-C. " : ""}La cantidad aislada no diagnostica dependencia.`;
}
function updateApnpCalcs() {
  let f = c()?.f;
  if (!f) return;
  if ($("calcTab")) $("calcTab").innerHTML = smokingResult(f);
  if ($("calcAlc")) $("calcAlc").innerHTML = alcoholResult(f);
}

// ---- 10. Suggestions with content, not only "how to ask" ----
const fieldTips = {
  mot: "Una frase corta con sus palabras y el tiempo de evolución: «dolor en el pecho desde ayer».",
  pa: "Inicio, cronología, características del síntoma principal, acompañantes, tratamientos recibidos y estado actual. Ancla fechas a eventos.",
  pe_pr: "Fecha o tiempo de inicio, circunstancia (esfuerzo, reposo, comida, trauma), forma de inicio (súbito / gradual) y primer síntoma.",
  pe_ev: "Cambios en orden: aparición de nuevos síntomas, mejoría o empeoramiento, episodios previos parecidos.",
  pe_tr: "Medicamentos (nombre, dosis, cuánto tiempo, quién lo indicó), remedios caseros, consultas y estudios previos y su resultado.",
  pe_ac: "Síntomas que persisten hoy, intensidad actual y limitación funcional.",
  al_a: "Súbito (segundos), agudo (horas), insidioso (días); qué hacía al empezar.",
  al_l: "Región anatómica precisa: epigastrio, hipocondrio derecho, retroesternal, fosa ilíaca derecha, lumbar…",
  al_i: "Hacia brazo izquierdo, mandíbula, espalda, en cinturón, hacia ingle o testículo, sin irradiación.",
  al_c: "Opresivo, punzante, urente (ardor), cólico, sordo, pulsátil, lancinante, transfictivo, tipo calambre.",
  al_int: "Escala 0–10, comparación con dolores previos, si lo despierta o le impide actividades.",
  al_at: "Agrava: esfuerzo, respiración, comida, movimiento, decúbito. Alivia: reposo, posición, analgésicos, antiácidos, vómito.",
  alimenta: "Comidas al día, frutas y verduras, refrescos y agua al día, comida rápida, sal, ayunos o dietas.",
  actividad: "Tipo (caminar, correr, gimnasio), minutos por sesión y veces por semana; meta: 150 min/semana moderada.",
  suenio: "Horas por noche, siestas, ronquido o apneas presenciadas, somnolencia de día, medicamentos para dormir.",
  higiene: "Baño y cambio de ropa, lavado de dientes al día, uso de hilo dental, lavado de manos.",
  tabaco: "Cigarro, puro, pipa, vapeador o cigarro electrónico, tabaco masticado; exposición en casa o trabajo (pasivo); intentos de dejarlo.",
  alcohol: "Cerveza, caguama, vino, tequila, mezcal, pulque, destilados de alta graduación; episodios de embriaguez, «crudas», problemas por beber.",
  sust: "Marihuana, cocaína, crack, cristal (metanfetamina), inhalantes (activo, thinner, «mona»), éxtasis, LSD, hongos, heroína/fentanilo, benzodiacepinas u opioides sin receta. Vía (fumada, inhalada, inyectada, oral), frecuencia, último consumo, si comparte jeringas.",
  vivienda: "Con quién vive, hacinamiento, fuente de agua (entubada, pipa, pozo), fecalismo al aire libre, humo de leña, fauna nociva.",
  mascotas: "Perros, gatos, aves, roedores, ganado; vacunación y desparasitación; mordeduras o arañazos recientes.",
  ocupacional: "Polvos, solventes, plaguicidas, metales, ruido, cargas, turnos nocturnos; viajes recientes y zonas endémicas; contacto con enfermos (TB, COVID).",
  social: "Red de apoyo, quién lo cuida, seguridad social (IMSS, ISSSTE, IMSS-Bienestar), gastos de bolsillo, inseguridad alimentaria, violencia.",
  infancia: "Sarampión, varicela, rubéola, parotiditis, escarlatina, fiebre reumática, asma, crisis convulsivas febriles; secuelas.",
  cronicas: "Diabetes, hipertensión, dislipidemia, cardiopatía, EPOC/asma, ERC, hipotiroidismo, VIH, cáncer, epilepsia: año del diagnóstico, tratamiento y control.",
  infecciones: "Tuberculosis (y contacto), hepatitis, VIH, COVID-19 grave, dengue, neumonías, infecciones urinarias de repetición.",
  hospital: "Motivo, año, días de estancia, si fue a terapia intensiva.",
  cirugia: "Procedimiento, año, motivo, complicaciones (sangrado, infección, reacción a anestesia).",
  transfusion: "Año, motivo, número de unidades, reacciones (fiebre, urticaria, disnea).",
  trauma: "Fracturas, traumatismo craneoencefálico, quemaduras, accidentes; secuelas.",
  its: "Sífilis, gonorrea, clamidia, VPH/verrugas, herpes, VIH, hepatitis B/C, tricomoniasis; tratamiento y pareja tratada.",
  alergias: "Medicamentos (penicilina, sulfas, AINE, contrastes), alimentos, látex, picaduras; tipo de reacción (urticaria, angioedema, anafilaxia).",
  grupo: "A, B, AB u O y Rh (+/−); de dónde lo sabe (credencial, laboratorio).",
  saludmental: "Depresión, ansiedad, intentos o ideas suicidas, tratamiento psiquiátrico, hospitalizaciones.",
  prevmed: "Glucosa, lípidos, presión, mastografía, colonoscopia, PSA, densitometría, prueba de VIH.",
  otrosapp: "Cualquier otro antecedente que el paciente considere importante.",
  g_plan: "Hormonales orales, inyectables, implante, DIU de cobre u hormonal, preservativo, OTB, vasectomía de la pareja, ninguno.",
  g_papres: "Normal, inflamatorio, ASC-US, LSIL, HSIL, VPH positivo; si recibió seguimiento.",
  sexual: "Parejas en el último año, uso de preservativo, prácticas de riesgo, pruebas de ITS recientes.",
  labs: "Fecha, valor con unidades y rango del laboratorio: BH, QS, ES, PFH, EGO, perfil de lípidos, HbA1c, troponinas.",
  gab: "Radiografías, ultrasonido, tomografía, electrocardiograma: fecha y conclusión del informe.",
  dx: "Del más al menos probable: sindromático, nosológico, etiológico; marca confirmado vs. sospecha.",
  plan: "Estudios que cambiarían la conducta y por qué.",
  manejo: "Medidas generales, dieta, soluciones, medicamentos (validados por el supervisor), interconsultas y vigilancia.",
};
const prevInput12 = input;
input = function (k, l, t = "text", opts = "", value = c()?.f[k] || "", handler = "setf") {
  if (t === "multi") {
    let sel = new Set(String(value).split("|").filter(Boolean));
    return `<div class="wide"><label>${esc(l)}</label><div class="checks">${opts
      .split("|")
      .map((o) => `<label><input type="checkbox" ${sel.has(o) ? "checked" : ""} onchange="toggleMulti('${k}','${o}',this.checked)"> ${esc(o)}</label>`)
      .join("")}</div></div>`;
  }
  let h = prevInput12(k, l, t, opts, value, handler);
  if (!fieldTips[k] || handler !== "setf") return h;
  let tip = `<p class="tip"><b>Sugerencias:</b> ${esc(fieldTips[k])}</p>`,
    i = h.indexOf('<p class="question">');
  if (i < 0) return h.replace("</label>", "</label>" + tip);
  let j = h.indexOf("</p>", i) + 4;
  return h.slice(0, j) + tip + h.slice(j);
};
function toggleMulti(k, o, on) {
  let sel = new Set(String(c().f[k] || "").split("|").filter(Boolean));
  if (on) sel.add(o);
  else sel.delete(o);
  if (o === "Ninguno" && on) sel = new Set(["Ninguno"]);
  else if (on) sel.delete("Ninguno");
  setf(k, [...sel].join("|"));
  renderMain();
}

// ---- 12. Vaccines: one check-box per dose, or all at once ----
const prevVxGroup = vxGroup;
vxGroup = function (g) {
  let ids = g.rows.map((r) => r.id).join(","),
    quick = `<div class="vx-quick"><div class="row"><b class="grow">Marcar rápido</b><button class="mini" data-ids="${ids}" onclick="vxMarkAll(this.dataset.ids,true)">Todas aplicadas</button><button class="mini" data-ids="${ids}" onclick="vxMarkAll(this.dataset.ids,false)">Quitar todas</button></div>${g.rows
      .map(
        (r) =>
          `<label><input type="checkbox" ${vxApplied(r.id) ? "checked" : ""} onchange="vxQuick('${r.id}',this.checked)"> ${esc(r.label)} · ${esc(vxInfo[r.v]?.[0] || "")}</label>`,
      )
      .join("")}<p class="note">Una casilla marcada se registra como «Aplicada referida». Fecha, lote y fuente son opcionales en el detalle de abajo.</p></div>`;
  return prevVxGroup(g).replace("</h2>", "</h2>" + quick);
};
function vxQuick(id, on) {
  if (on && vxApplied(id)) return;
  vxSet(id, "status", on ? "Aplicada referida" : "Sin registrar");
}
function vxMarkAll(ids, on) {
  let list = ids.split(",").filter(Boolean),
    r = vx().records;
  for (let id of list) {
    r[id] ??= {};
    if (on && vxApplied(id)) continue;
    r[id].status = on ? "Aplicada referida" : "Sin registrar";
  }
  persist();
  renderMain();
}

// ---- Rendering hooks ----
const prevRender12 = renderMain;
renderMain = function () {
  prevRender12();
  let m = $("main");
  if (page === "apnp" && c()) {
    for (let [title, id] of [
      ["Tabaquismo · índice tabáquico", "calcTab"],
      ["Alcohol · bebidas estándar", "calcAlc"],
    ]) {
      let h = [...m.querySelectorAll(".panel > h2")].find((h) => h.textContent === title);
      h?.parentElement.insertAdjacentHTML("beforeend", `<div class="calc-result" id="${id}"></div>`);
    }
    updateApnpCalcs();
  }
  if (page === "ef")
    for (let h of m.querySelectorAll("h3"))
      if (h.textContent === "Guía de maniobras") {
        h.textContent = "Técnicas y maniobras semiológicas · ficha técnica";
        h.insertAdjacentHTML("afterend", '<p class="note">Toca cada maniobra para ver material, posición, técnica, interpretación y precauciones.</p>');
      }
};
$("main").addEventListener("input", () => {
  if (page === "apnp") updateApnpCalcs();
});
