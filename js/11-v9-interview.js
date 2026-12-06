// v9: non-redundant interview, interview tips.
// Classic script: shares globals with the other js/ files; load order matters (see index.html).
"use strict";
// Interview organization: keep old data in its original fields for backups/export, but stop asking the same question twice.
sections.splice(
  sections.findIndex((s) => s[0] === "app"),
  0,
  ["vacc", "04b · Vacunación"],
);
const interviewLegacy = {
  motivo: ["inicio", "local", "caracter", "modifica", "evol"],
  apnp: ["vacunas", "dieta", "agua"],
  repro: ["menstrual", "obst"],
};
function hideFields(section, keys) {
  groups2[section] = groups2[section].map(([t, ks]) => [t, ks.filter((k) => !keys.includes(k))]).filter(([t, ks]) => ks.length);
}
for (let [s, ks] of Object.entries(interviewLegacy)) hideFields(s, ks);
// Narrative, PEPA and ALICIA are complementary, not three separate interviews.
const changeLabel = (s, k, l) => {
  let a = fields[s].find((a) => a[0] === k);
  if (a) a[1] = l;
};
changeLabel("motivo", "pa", "Narración inicial (una vez, palabras del paciente)");
changeLabel("motivo", "asoc", "Síntomas asociados y negativos pertinentes (solo los no registrados)");
changeLabel("motivo", "impacto", "Impacto / preocupación (solo si falta)");
changeLabel("apnp", "alimenta", "Alimentación e hidratación habitual");
changeLabel("apnp", "actividad", "Actividad física habitual");
changeLabel("apnp", "vivienda", "Vivienda, convivientes, servicios, agua y saneamiento");
changeLabel("repro", "desarrollo", "Crecimiento, desarrollo y escolaridad");
changeLabel("repro", "prevencion", "Otros tamizajes reproductivos (no repetir citología / VPH)");
changeLabel("app", "prevmed", "Otros tamizajes preventivos (no repetir vacunas ni citología)");
changeLabel("app", "otrosapp", "Otros antecedentes no registrados");
changeLabel("lab", "tratprev", "Tratamientos documentados en estudios o informes (solo información nueva)");
changeLabel("repro", "andro", "Antecedentes andrológicos / urológicos previos, no síntomas actuales");
changeLabel("apnp", "social", "Apoyo, acceso a servicios y seguridad alimentaria (ampliar solo si falta)");
changeLabel("ficha", "civil", "Estado civil / convivencia");
Object.assign(guides, {
  pa: "Cuénteme qué ha ocurrido desde que se encontraba bien. Escuche sin interrumpir. Después completa PEPA y ALICIA con lo ya narrado; pregunta únicamente los huecos.",
  pe_pr: "Recupera el inicio de su relato; si falta: ¿Qué fue lo primero que notó y cuándo?",
  pe_ev: "Ordena lo ya narrado; si falta: ¿Qué ocurrió después?",
  pe_tr: "¿Qué ha intentado y qué resultado tuvo? Los fármacos vigentes van una vez en conciliación; aquí solo contexto y respuesta.",
  pe_ac: "¿Qué molestias persisten hoy? No volver a preguntar las ya descritas.",
  al_a: "Usa el inicio PEPA si se refiere al mismo dolor; precisa solo circunstancias faltantes.",
  al_l: "¿En qué zona lo siente? Señale con un dedo si puede.",
  al_c: "¿Cómo describiría el dolor con sus palabras? Evita ofrecer opciones antes de escuchar.",
  al_int: "¿Cuánto limita sus actividades? Si procede, escala 0 a 10.",
  al_at: "¿Qué ha notado que lo modifica?",
  duracion: "Solo si no quedó claro: ¿Cuánto dura cada episodio y con qué frecuencia?",
  asoc: "Completa solo los acompañantes y negativos que no se hayan establecido en el relato.",
  impacto: "¿Qué actividad dejó de hacer o qué le preocupa más? Omite si ya lo explicó.",
  fam_compos:
    "Empieza por panorama familiar: ¿Qué enfermedades importantes recuerda en padres, hermanos, hijos y abuelos? Luego usa la lista solo para aclarar o verificar lo faltante.",
  familia: "Notas de antecedentes no cubiertos por las categorías; no repitas el panorama.",
  famneg: "Solo aclaraciones no cubiertas por las casillas individuales.",
  alimenta: "Cuénteme qué comió y bebió ayer, desde que despertó hasta dormir. ¿Cómo se parece a un día habitual?",
  actividad: "¿Qué actividad física hace en una semana habitual? ¿Cuánto dura?",
  vivienda: "¿Cómo es su vivienda, con quién vive y qué servicios tiene? Si ya indicó convivientes, no los repitas.",
  social: "¿Qué obstáculos tiene para conseguir atención, medicinas, alimentos o apoyo? Aprovecha lo registrado en identificación.",
  desarrollo: "¿Cómo ha evolucionado su crecimiento, alimentación, habilidades y escolaridad? Vacunación se revisa en su módulo.",
  prevmed: "¿Qué otros controles preventivos le han realizado y qué resultados obtuvo? Omite vacunas y pruebas ya registradas.",
  prevencion: "¿Qué otras pruebas de salud reproductiva le han realizado? No repitas Papanicolaou o anticoncepción.",
  otrosapp: "¿Hay algún antecedente importante que aún no hayamos comentado?",
  tratprev: "Transcribe solo datos nuevos procedentes de informes; no repitas el tratamiento ya descrito en PEPA o medicamentos.",
  andro:
    "¿Qué diagnósticos o procedimientos urológicos/andrológicos ha tenido? Los síntomas actuales se revisan en padecimiento o sistemas.",
  civil: "¿Cuál es su estado civil o situación de convivencia? La red de apoyo se amplía solo si hace falta.",
});
// Explicit duplicates within ROS: keep source location, expose old records and conflicts rather than overwriting.
const rosAliases = {
  "Hepatobiliar|Prurito": "Piel y tegumentos|Prurito",
  "Gastrointestinal|Ictericia": "Hepatobiliar|Ictericia",
  "Endocrino|Galactorrea": "Genital / reproductor|Galactorrea",
  "Vascular periférico|Dolor al caminar": "Cardiovascular|Claudicación",
  "Anorrectal|Sangrado rectal": "Gastrointestinal|Hematoquecia",
};
// Claudication vs generic pain while walking, and hematochezia vs rectal bleeding are not strictly identical: retain as distinct.
delete rosAliases["Vascular periférico|Dolor al caminar"];
delete rosAliases["Anorrectal|Sangrado rectal"];
for (let old of Object.keys(rosAliases)) {
  let [r, s] = old.split("|");
  ros[r] = ros[r]
    .split("|")
    .filter((x) => x !== s)
    .join("|");
}
function rosLegacy() {
  let x = c(),
    list = [];
  for (let [old, now] of Object.entries(rosAliases)) {
    let a = x.ros[old],
      b = x.ros[now];
    if (a && a !== "No interrogado") {
      if (!b || b === "No interrogado") {
        x.ros[now] = a;
        if (x.ros[old + "|detalle"] && !x.ros[now + "|detalle"]) x.ros[now + "|detalle"] = x.ros[old + "|detalle"];
      } else if (a !== b || (x.ros[old + "|detalle"] && x.ros[old + "|detalle"] !== x.ros[now + "|detalle"]))
        list.push(old + ": " + a + " " + (x.ros[old + "|detalle"] || "") + " / " + now + ": " + b + " " + (x.ros[now + "|detalle"] || ""));
    }
  }
  return list;
}
const interTips = {
  ficha: [
    "Identificación y calidad del relato",
    "Empieza por explicar el propósito y acordar los temas. Evalúa idioma, audición, cognición o necesidad de intérprete; no confundas dificultad de comunicación con falta de cooperación. Si hay acompañante, identifica quién aporta cada dato.",
  ],
  motivo: [
    "Escucha primero, organiza después",
    "Deja que cuente la historia sin sugerir diagnósticos. Ancla tiempos a eventos cotidianos: ¿fue antes o después de ir al hospital? Si cambian las fechas, resume ambas versiones y pide aclaración sin acusar. Si ya describió el dolor, completa ALICIA sin volver a hacer todo el interrogatorio. Ante alarma, prioriza atención.",
  ],
  ahf: [
    "Memoria familiar y desconocimiento",
    "No todos conocen los diagnósticos de familiares. Pregunta por parentesco, edad y qué le dijeron, sin convertir “no sé” en negativo. Si menciona “murió del corazón”, aclara si hubo diagnóstico, no asumas infarto.",
  ],
  apnp: [
    "Temas susceptibles a subregistro",
    "Normaliza sin sugerir respuesta: “Pregunto esto a todas las personas porque puede influir en la atención”. Tabaco: incluye vapeo, ocasional y pasivo; alcohol: pregunta por cantidad en el último día típico y episodios intensivos, no por “alcoholismo”. Sustancias: privacidad y preguntas neutrales. Alimentación: recuerdo de 24 horas. Si hay discrepancia, aclara unidades y periodo; no supongas engaño.",
  ],
  app: [
    "Antecedentes y alergias",
    "“¿Qué le dijeron que tenía?” y “¿qué tratamiento recibió?” ayudan a separar diagnósticos de sospechas. En alergias pregunta qué reacción ocurrió y cuándo, no asumas alergia por náusea. Verifica informes si están autorizados. Diferencia enfermedad pasada de síntoma actual.",
  ],
  meds: [
    "Adherencia y medicamentos omitidos",
    "“A muchas personas les cuesta tomar todas sus medicinas. En los últimos siete días, ¿cuáles dosis se le dificultó tomar?” Pide envases/recetas, incluye gotas, suplementos, remedios, automedicación, medicamentos suspendidos y motivo. No preguntar “¿sí se los toma bien?”. Verifica nombres y dosis sin culpabilizar.",
  ],
  repro: [
    "Privacidad y consentimiento",
    "Pide permiso antes de hablar de sexualidad, pérdidas gestacionales y violencia. Si es apropiado, entrevista a solas y explica límites de confidencialidad. No asumas prácticas, parejas ni deseo reproductivo. Pregunta “¿Qué métodos de protección utiliza y cuándo?”; si hay resistencia, ofrece retomar después. Las preguntas sobre seguridad o coerción pueden requerir formulación directa y protocolo de protección.",
  ],
  ros: [
    "Evitar el interrogatorio repetitivo",
    "Antes de pasar cada sistema, consulta lo ya obtenido. Marca Presente o Negado solo si fue realmente referido; si estaba en PEPA, registra la fuente sin preguntar otra vez. Usa preguntas abiertas para descubrir datos nuevos y preguntas cerradas dirigidas solo para precisar o verificar alarmas. Un síntoma no mencionado no es un síntoma negado.",
  ],
  ef: [
    "Hallazgos objetivos, no interrogatorio repetido",
    "La historia subjetiva y la exploración objetiva son distintas. Explica lo que harás y pide consentimiento; si ya mediste un pulso o exploraste yugulares, registra el mismo hallazgo en su región principal y referencia el otro apartado. No repitas maniobras dolorosas solo para llenar campos.",
  ],
  lab: [
    "Verificación documental",
    "Separa lo que el paciente recuerda de los informes revisados. Si ya recogiste el resultado estructurado, no lo copies otra vez en la narración; indica fuente y fecha relativa.",
  ],
  integ: [
    "Confirmar y resumir",
    "Antes de cerrar, resume los puntos importantes: “Entendí que… ¿qué corregiría o agregaría?”. Registra discrepancias como pendientes. Para comprender indicaciones usa devolución de comprensión: “¿Cómo explicaría lo que acordamos?”. No se trata de poner a prueba al paciente.",
  ],
  soap: [
    "Seguimiento",
    "No repitas toda la historia: pregunta qué cambió desde la consulta anterior, tratamientos, barreras y nuevos síntomas. Confirma hallazgos críticos y actualiza el plan.",
  ],
};
function tipPanel(p) {
  let t = interTips[p];
  return t
    ? panel(
        "Estrategia de entrevista · " + t[0],
        `<p>${esc(t[1])}</p><p class="note">${link(vxRefs.interview, "AAFP · comunicación clínica")} ${p === "repro" || p === "apnp" ? " · " + link(vxRefs.sexual, "CDC · entrevista sensible") : ""}</p>`,
      )
    : "";
}
const prevGroup9 = groupPanels;
groupPanels = function (s) {
  let h = prevGroup9(s),
    legacy = (interviewLegacy[s] || []).filter((k) => String(c().f[k] || "").trim());
  if (legacy.length)
    h += `<details class="panel"><summary>Datos anteriores conservados (no volver a preguntar)</summary><div class="grid">${legacy.map((k) => input(...fields[s].find((a) => a[0] === k))).join("")}</div></details>`;
  if (s === "apnp")
    h += panel(
      "Vacunación (registro único)",
      `<p>Consulta y registra las dosis en el módulo de vacunación; no repitas aquí. ${esc(vx().context.childSummary || "Esquema infantil aún sin confirmar.")}</p><button onclick="go('vacc')">Abrir vacunación</button>`,
    );
  return h;
};
const prevSidebar9 = sidebar;
sidebar = function () {
  prevSidebar9();
  if (c() && $("side")) {
    let s = $("side");
    let old = s.querySelector(".vx-side");
    if (old) old.remove();
    let d = document.createElement("div");
    d.className = "panel vx-side";
    d.innerHTML = `<b>Vacunación</b><p class="note">${esc(vx().context.childSummary || "Sin resumen infantil registrado")}</p><button class="mini" onclick="go('vacc')">Revisar esquema</button>`;
    s.append(d);
  }
};
const prevRender9 = renderMain;
renderMain = function () {
  if (page === "vacc" && c()) {
    $("main").innerHTML = vxPanel();
    return;
  }
  if (page === "ros" && c()) rosLegacy();
  prevRender9();
  if (c() && interTips[page]) {
    let main = $("main");
    let d = document.createElement("div");
    d.innerHTML = tipPanel(page);
    let first = main.querySelector(".panel");
    if (first) first.before(d.firstElementChild);
    else main.append(d.firstElementChild);
  }
  if (page === "ros" && c()) {
    let conflicts = rosLegacy();
    let main = $("main");
    let d = document.createElement("div");
    let f = c().f;
    let prior = [f.pa, f.redaccion, f.pe_pr, f.pe_ev, f.pe_ac, f.asoc].filter(Boolean).join("\n");
    d.innerHTML = panel(
      "Consultar lo que ya se preguntó",
      `<details><summary>Relato y síntomas asociados previamente registrados</summary><pre>${esc(prior || "Sin relato previo registrado.")}</pre><button class="mini" onclick="go('motivo')">Ir a padecimiento</button></details><p class="note">Si ya se obtuvo un síntoma, selecciona el estado correspondiente y marca su procedencia. No repetirlo salvo duda clínica o cambio.</p>${conflicts.length ? `<div class="alert">Datos anteriores discordantes: ${esc(conflicts.join("; "))}. Revisa sin sobrescribir automáticamente.</div>` : ""}`,
    );
    let first = main.querySelector(".panel");
    if (first) first.before(d.firstElementChild);
    let items = main.querySelectorAll(".sym");
    items.forEach((el, i) => {
      let symptom = ros[rosOpen]?.split("|")[i];
      if (!symptom) return;
      let key = rosOpen + "|" + symptom,
        sel = document.createElement("select");
      sel.className = "vx-source";
      sel.setAttribute("aria-label", "Procedencia de " + symptom);
      sel.innerHTML = opt(
        [
          "Sin registrar",
          "Padecimiento actual / PEPA",
          "Antecedentes ya registrados",
          "Pregunta nueva",
          "Informante / documento",
          "Aclaración posterior",
        ],
        c().ros[key + "|fuente"] || "Sin registrar",
      );
      sel.onchange = () => {
        c().ros[key + "|fuente"] = sel.value;
        persist();
      };
      el.after(sel);
    });
  }
};
const prevReview9 = reviewText;
reviewText = function () {
  let a = prevReview9();
  let r = rosLegacy();
  if (r.length) a.push(["Discrepancias de interrogatorio anterior", r.join("\n")]);
  a.push(["Vacunación · registro individual", vxExport()]);
  let prov = Object.entries(c().ros)
    .filter(([k, v]) => k.endsWith("|fuente") && v && v !== "Sin registrar")
    .map(([k, v]) => k.replace("|fuente", "") + ": " + v);
  if (prov.length) a.push(["Procedencia de síntomas", prov.join("\n")]);
  return a;
};
const prevPrepare9 = prepareAI;
prepareAI = function () {
  prevPrepare9();
  try {
    let j = JSON.parse(aiText);
    j.vacunacion_registrada = vxExport();
    aiText = JSON.stringify(j, null, 2);
    renderMain();
  } catch (e) {
    console.warn(e);
  }
};
const prevOral9 = oralData;
oralData = function () {
  let j = prevOral9();
  j.vacunacion_registrada = vxExport();
  return j;
};
const prevLocal9 = oralLocal;
oralLocal = function () {
  prevLocal9();
  let z = vxExport();
  if (z !== "Sin registro individual de vacunación.") $("oralOutput").value += "\n\nVacunación (seleccionar solo datos pertinentes): " + z;
};
const oldVisit9 = newVisit;
newVisit = function (p) {
  oldVisit9(p);
  let a = patient().visits,
    prev = a[a.length - 2];
  if (prev?.vaccination) {
    c().vaccination = JSON.parse(JSON.stringify(prev.vaccination));
    let z = c().vaccination;
    delete z.context.months;
    delete z.context.weeks;
    delete z.context.preg;
    for (let k of ["tdapPreg", "rsvPreg"]) {
      let d = z.records[k];
      if (d) {
        z.extra.push({
          name:
            k === "tdapPreg" ? "Tdpa · consulta anterior (gestación por confirmar)" : "VSR · consulta anterior (gestación por confirmar)",
          date: d.date || "",
          status: d.status || "",
          note: [d.product, d.source, d.notes].filter(Boolean).join(" · "),
        });
        delete z.records[k];
      }
    }
    persist();
  }
};
