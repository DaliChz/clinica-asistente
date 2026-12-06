// v9: vaccination schedule and records.
// Classic script: shares globals with the other js/ files; load order matters (see index.html).
"use strict";
// v9: vaccination record and non-redundant clinical interviewing
const vxRefs = {
  pvu: "https://www.gob.mx/salud/censia/documentos/lineamientos-generales-pvu-2026",
  cart: "https://www.gob.mx/salud/documentos/cartillas-nacionales-de-salud-2026",
  winter: "https://www.gob.mx/salud/articulos/campana-nacional-de-vacunacion-para-la-temporada-invernal-2026-2027?idiom=es",
  hpv: "https://www.gob.mx/salud/censia/documentos/lineamientos-generales-vph-2026",
  manual: "https://www.gob.mx/salud/censia/es/articulos/manual-de-vacunacion-2021-295402",
  vis: "https://www.cdc.gov/vaccines/hcp/current-vis/",
  bcg: "https://www.who.int/groups/global-advisory-committee-on-vaccine-safety/topics/bcg-vaccines",
  amend: "https://www.gob.mx/cms/uploads/attachment/file/1058162/ENMIENDA_LINEAMIENTOS_2026.pdf",
  interview: "https://www.aafp.org/afp/2017/0101/p29",
  sexual: "https://www.cdc.gov/sti/hcp/clinical-guidance/taking-a-sexual-history.html",
};
// Name, purpose, series and route, common adverse events / uncommon important events, precautions, interviewing cue, primary source.
const vxInfo = {
  bcg: [
    "BCG (bacilo de Calmette-Guérin)",
    "Formas graves de tuberculosis infantil, especialmente meníngea y diseminada.",
    "Una dosis al nacimiento, intradérmica; volumen según biológico autorizado.",
    "Pápula, pequeña úlcera y cicatriz local esperadas; adenitis supurativa (ganglio inflamado con pus), absceso y enfermedad diseminada raros.",
    "Vacuna viva: valorar inmunodeficiencia, peso/estado neonatal y exposición a VIH según manual. La cicatriz sola no confirma ni excluye vacunación.",
    "¿Qué vacunas recibió al nacer? ¿Qué anotaron en la cartilla?",
    "bcg",
  ],
  hb: [
    "Hepatitis B",
    "Infección por VHB, hepatitis crónica, cirrosis y cáncer hepático.",
    "Dosis al nacimiento lo antes posible, idealmente primeras 24 h; hexavalente a 2, 4, 6 y 18 meses. Rescate desde 11 años si no hay antecedente: serie de 3 dosis; verificar producto e intervalos (habitualmente 0, 1 y 6 meses). IM (intramuscular), volumen según edad/producto.",
    "Dolor local, fiebre, cefalea; reacción alérgica grave rara.",
    "Si madre HBsAg positiva/desconocida, valorar profilaxis neonatal urgente e inmunoglobulina según protocolo. Diálisis o inmunosupresión: pauta específica.",
    "¿Qué recuerda de las dosis de hepatitis B? ¿Cuenta con registro de vacunación o serología cuando se indicó?",
    "pvu",
  ],
  hex: [
    "Hexavalente acelular (DPaT, VIP, HB, Hib)",
    "Difteria, tétanos, tos ferina, poliomielitis, hepatitis B e infección invasiva por Haemophilus influenzae tipo b.",
    "Cuatro dosis: 2, 4, 6 y 18 meses; habitualmente 0.5 mL IM.",
    "Dolor, enrojecimiento, fiebre, irritabilidad; reacciones graves infrecuentes.",
    "Anafilaxia a componente; encefalopatía sin otra causa tras vacuna con tos ferina requiere evaluación. No duplicar antígenos de otros esquemas sin revisión.",
    "¿Qué dosis de pentavalente o hexavalente aparecen en la cartilla? ¿En qué fechas?",
    "pvu",
  ],
  rota: [
    "Rotavirus",
    "Gastroenteritis grave y deshidratación por rotavirus.",
    "RV1 monovalente: 2 y 4 meses, vía oral. Si fue RV5, serie diferente (3 dosis); volumen y límites de edad según producto. No iniciar ni completar fuera de límites sin valoración.",
    "Irritabilidad, diarrea o vómito transitorios; invaginación intestinal rara (un segmento intestinal se introduce en otro).",
    "Antecedente de invaginación, inmunodeficiencia combinada grave o alergia grave: contraindicación; verificar edades máximas. Dolor abdominal intenso, vómitos persistentes o sangre en heces tras vacuna requieren atención urgente.",
    "¿Recuerda vacunas en gotitas por la boca? Verifiquemos marca y dosis en la cartilla.",
    "pvu",
  ],
  pcv: [
    "Neumocócica conjugada (PCV)",
    "Enfermedad invasiva neumocócica, meningitis y neumonía por serotipos incluidos.",
    "Infancia: 2, 4 y 12 meses (0.5 mL IM habitual). A partir de 60 años y grupos de riesgo: verificar tipo PCV13/PCV20, dosis previas e intervalo con lineamiento vigente. No es anual.",
    "Dolor, fiebre, irritabilidad, fatiga; alergia grave rara.",
    "Anafilaxia a componentes; rescate e inmunosupresión/asplenia requieren esquema individualizado.",
    "¿Le han aplicado alguna vacuna contra neumococo o neumonía? ¿Cuál y cuándo?",
    "pvu",
  ],
  srp: [
    "SRP (triple viral)",
    "Sarampión, rubéola y parotiditis (paperas).",
    "12 y 18 meses; cohorte nacida antes de julio de 2020: segunda dosis histórica a los 6 años. Usualmente 0.5 mL subcutánea según producto. Campañas pueden incluir dosis temprana que no sustituye serie regular.",
    "Fiebre, exantema (erupción), dolor local; convulsión febril, trombocitopenia o anafilaxia raras.",
    "Vacuna viva: no aplicar en embarazo o inmunosupresión grave; revisar productos sanguíneos recientes.",
    "¿Qué dosis de triple viral tiene registradas? ¿Recibió dosis adicionales por campaña?",
    "pvu",
  ],
  ha: [
    "Hepatitis A",
    "Hepatitis viral A; reduce enfermedad y complicaciones.",
    "PVU 2026: incorporación a los 18 meses; estrategia de transición en niñas y niños de 1 año sin antecedente. Habitualmente 0.5 mL IM; pautas privadas o de riesgo pueden diferir.",
    "Dolor local, cefalea, cansancio, fiebre; alergia grave rara.",
    "Alergia grave a dosis previa/componentes; verificar cohorte y producto. No exigir retrospectivamente a adultos el esquema de 2026.",
    "¿En la cartilla aparece hepatitis A? ¿Fue del programa público o particular?",
    "pvu",
  ],
  dpt: [
    "DPT (triple bacteriana)",
    "Difteria, tos ferina y tétanos.",
    "Refuerzo a los 4 años; habitualmente 0.5 mL IM.",
    "Dolor local, fiebre, irritabilidad; reacciones intensas o neurológicas infrecuentes.",
    "Revisar reacción grave previa y antecedentes neurológicos asociados a componente pertussis.",
    "¿Qué refuerzo le pusieron alrededor de los cuatro años? Revisemos el registro.",
    "pvu",
  ],
  flu: [
    "Influenza estacional",
    "Influenza y complicaciones respiratorias.",
    "6–59 meses: primera temporada 2 dosis separadas al menos 4 semanas si no completó serie; después una por temporada. ≥60 años, embarazo, personal de salud y 5–59 con riesgo: una por temporada, según campaña. IM; volumen según producto/edad.",
    "Dolor local, fiebre, mialgia (dolor muscular), cefalea; anafilaxia rara.",
    "Revisar alergia grave a dosis previa y antecedente de Guillain-Barré temporalmente relacionado; seguir protocolo vigente.",
    "¿Cuándo recibió la última vacuna contra influenza? ¿Fue en esta temporada de frío?",
    "winter",
  ],
  covid: [
    "COVID-19",
    "Enfermedad grave y muerte por SARS-CoV-2.",
    "6–59 meses: revisar serie inicial (PVU 2026: 2 dosis separadas 4 semanas si no completó serie) y dosis estacional. ≥60, embarazo y grupos de riesgo: según campaña y producto; verificar número, intervalo y volumen vigentes.",
    "Dolor local, cansancio, cefalea, fiebre; miocarditis/pericarditis infrecuentes con ciertos productos; anafilaxia rara.",
    "Antecedente de reacción grave o miocarditis tras dosis requiere evaluación; revisar biológico y grupo objetivo.",
    "¿Qué vacunas contra COVID recibió, cuándo fue la última y qué reacción tuvo?",
    "winter",
  ],
  hpv: [
    "VPH (virus del papiloma humano)",
    "Previene infecciones por tipos vacunales y cánceres asociados; algunas formulaciones también verrugas genitales.",
    "Campaña 2026: niñas y niños de quinto de primaria o 11 años no escolarizados, una dosis. Personas con VIH de 11–49 años: 3 dosis 0, 2, 6 meses según PVU; otros grupos según campaña. 0.5 mL IM habitual.",
    "Dolor local, cefalea, fiebre, síncope (desmayo); alergia grave rara.",
    "Diferir durante embarazo; revisar reacción grave previa. No sustituye tamizaje de cáncer cervical.",
    "¿Recuerda una vacuna contra VPH en la escuela o centro de salud? ¿Cuántas dosis y fechas?",
    "hpv",
  ],
  td: [
    "Td (tétanos y difteria)",
    "Tétanos y difteria.",
    "Esquema primario completo: refuerzo cada 10 años. Sin esquema documentado: valorar 3 dosis 0, 1, 12 meses según PVU. 0.5 mL IM habitual. Heridas: valorar profilaxis específica, no usar regla decenal sola.",
    "Dolor, inflamación, fiebre; reacción local intensa o alergia grave infrecuente.",
    "Reacción grave previa; valorar heridas, inmunoglobulina y antecedentes según protocolo.",
    "¿Cuándo fue su última vacuna contra tétanos, por rutina o por una herida?",
    "pvu",
  ],
  sr: [
    "SR (doble viral) / SRP de rescate",
    "Sarampión y rubéola; SRP añade parotiditis.",
    "Enmienda 2026: personas de 13–49 años sin esquema, una dosis SR (SRP si no hay SR). Otras edades/esquemas: revisar campaña y cartilla. Usualmente 0.5 mL SC.",
    "Fiebre, exantema, artralgias (dolor articular); reacciones graves raras.",
    "Vacuna viva: contraindicada en embarazo e inmunosupresión grave.",
    "¿Qué registros tiene de sarampión y rubéola de la infancia o campañas posteriores?",
    "amend",
  ],
  tdap: [
    "Tdpa (tétanos, difteria y tos ferina acelular)",
    "Protección materna y del lactante frente a tos ferina, además de tétanos y difteria.",
    "Una dosis en cada embarazo desde semana 20, preferentemente 27–36; 0.5 mL IM habitual. Personal de salud: valorar por riesgo y esquema.",
    "Dolor local, cansancio, cefalea, fiebre; alergia grave rara.",
    "Revisar antecedentes de anafilaxia o encefalopatía relacionada con pertussis. No sustituye revisión de esquema primario.",
    "¿Qué vacunas recibió durante este embarazo y en qué semana?",
    "pvu",
  ],
  rsv: [
    "VSR (virus sincicial respiratorio) materna",
    "Reduce enfermedad respiratoria grave por VSR en lactantes durante primeros meses de vida.",
    "Campaña 2026–2027: una dosis durante embarazo entre semanas 32 y 36, según producto y lineamiento; IM. Revisar antecedentes de vacunación en gestaciones previas.",
    "Dolor local, cefalea, mialgias; alergia grave rara.",
    "Fuera de ventana gestacional o con antecedentes relevantes: consultar protocolo. No equivale al anticuerpo monoclonal neonatal.",
    "¿Le explicaron la vacuna contra virus sincicial respiratorio? ¿La recibió en este embarazo y en qué semana?",
    "winter",
  ],
  var: [
    "Varicela",
    "Varicela y complicaciones.",
    "PVU: situación específica, una dosis a los 12 meses en niñas y niños de guarderías/centros de cuidados infantiles según lineamiento; otros esquemas según producto y riesgo. 0.5 mL SC habitual.",
    "Dolor local, fiebre, exantema leve; eventos graves raros.",
    "Vacuna viva: embarazo, inmunosupresión grave; verificar antecedente de enfermedad o vacunación.",
    "¿Tuvo varicela confirmada o recibió vacuna? ¿Hay registro?",
    "pvu",
  ],
  zoster: [
    "Herpes zóster",
    "Reactivación del virus varicela-zóster y neuralgia posherpética.",
    "Complementaria, no universal PVU: vacuna recombinante, habitualmente 2 dosis IM separadas 2–6 meses; valorar edad/riesgo y ficha local.",
    "Dolor local, fatiga, mialgias, fiebre; alergia grave rara.",
    "Verificar indicación, inmunosupresión y producto.",
    "¿Le han aplicado una vacuna contra herpes zóster o culebrilla?",
    "vis",
  ],
  men: [
    "Meningocócica",
    "Enfermedad meningocócica invasiva por serogrupos cubiertos.",
    "Complementaria por riesgo, viajes, brote o indicación médica; número, intervalo y dosis dependen de producto y edad.",
    "Dolor local, cefalea, fiebre, fatiga; alergia grave rara.",
    "Asplenia, deficiencias del complemento o inhibidores del complemento requieren valoración específica.",
    "¿Ha recibido vacunas especiales por viaje, enfermedad o exposición?",
    "vis",
  ],
  rab: [
    "Rabia",
    "Prevención de rabia tras exposición o por riesgo ocupacional.",
    "No es esquema rutinario: profilaxis pre/postexposición según protocolo, tipo de exposición, antecedente e inmunoglobulina cuando corresponda.",
    "Dolor local, cefalea, náuseas; alergia grave rara.",
    "Mordedura o exposición sospechosa exige atención inmediata, no esperar completar historia.",
    "¿Ha recibido vacuna o inmunoglobulina por mordedura o exposición?",
    "manual",
  ],
};
const vxStates = [
  "Sin registrar",
  "Aplicada documentada",
  "Aplicada referida",
  "No aplicada (referido)",
  "Desconocida",
  "Diferida / contraindicación referida",
  "No aplica confirmado",
];
const childRows = [
  ["bcg0", "bcg", 0, "Nacimiento · dosis única"],
  ["hb0", "hb", 0, "Nacimiento · dosis neonatal"],
  ["hex1", "hex", 2, "2 meses · dosis 1"],
  ["rota1", "rota", 2, "2 meses · dosis 1"],
  ["pcv1", "pcv", 2, "2 meses · dosis 1"],
  ["hex2", "hex", 4, "4 meses · dosis 2"],
  ["rota2", "rota", 4, "4 meses · dosis 2"],
  ["pcv2", "pcv", 4, "4 meses · dosis 2"],
  ["hex3", "hex", 6, "6 meses · dosis 3"],
  ["srp1", "srp", 12, "12 meses · dosis 1"],
  ["pcv3", "pcv", 12, "12 meses · refuerzo"],
  ["hex4", "hex", 18, "18 meses · dosis 4"],
  ["srp2", "srp", 18, "18 meses · dosis 2 (cohorte actual)"],
  ["ha1", "ha", 18, "18 meses · incorporación 2026"],
  ["dpt4", "dpt", 48, "4 años · refuerzo"],
];
function vx() {
  let x = c();
  x.vaccination ??= { records: {}, context: {}, extra: [] };
  x.vaccination.records ??= {};
  x.vaccination.context ??= {};
  x.vaccination.extra ??= [];
  return x.vaccination;
}
function vxAge() {
  let f = c().f,
    z = vx().context;
  let raw = String(z.months ?? "").trim();
  if (raw !== "" && Number(raw) >= 0) return Number(raw);
  let a = String(f.edad ?? "").trim();
  if (a !== "" && Number(a) >= 0) return Number(a) * 12;
  if (f.etapa === "Recién nacido") return 0;
  return null;
}
function vxSeason() {
  return vx().context.season || "2026-2027";
}
function vxContext(k, v) {
  vx().context[k] = v;
  persist();
  renderMain();
}
function vxSet(id, k, v) {
  let d = vx().records;
  d[id] ??= {};
  d[id][k] = v;
  persist();
  if (k === "status") {
    let open = [...document.querySelectorAll(".vx-dose[open]")].map((e) => e.dataset.vx);
    renderMain();
    document.querySelectorAll(".vx-dose").forEach((e) => {
      if (open.includes(e.dataset.vx)) {
        e.open = true;
        let parent = e.parentElement;
        if (parent?.tagName === "DETAILS") parent.open = true;
      }
    });
  }
}
function vxRec(id) {
  return vx().records[id] || {};
}
function vxApplied(id) {
  return ["Aplicada documentada", "Aplicada referida"].includes(vxRec(id).status);
}
function vxRows() {
  let z = vx().context,
    m = vxAge(),
    f = c().f,
    adult = m !== null ? m >= 240 : ["Adulto", "Adulto mayor"].includes(f.etapa),
    preg = f.etapa === "Embarazo" || z.preg === "Sí",
    season = vxSeason(),
    risk = z.risk === "Sí",
    worker = z.worker === "Sí",
    unknownRisk = z.risk !== "Sí" && z.risk !== "No",
    isOlder = m !== null ? m >= 720 : f.etapa === "Adulto mayor",
    kid = m !== null && m < 120;
  let history = m !== null && m >= 120;
  let g = [];
  let rows = childRows.map(([id, v, age, label]) => ({
    id,
    v,
    age,
    label: history ? "Referencia histórica · " + label : label,
    tag: history
      ? "Histórico; cotejar cartilla de su cohorte"
      : m === null
        ? "Edad no registrada"
        : m < age
          ? "Etapa futura (no pendiente)"
          : "Revisar si corresponde por cohorte",
    eligible: !history && m !== null && m >= age,
  }));
  if (m !== null && m >= 72)
    rows.push({
      id: "srp6",
      v: "srp",
      label: "6 años · segunda dosis histórica / rescate",
      tag: "Solo cohorte y antecedentes aplicables; no duplicar dosis 2",
    });
  if (kid)
    rows.push(
      {
        id: "ha12transition",
        v: "ha",
        label: "12–17 meses · transición 2026",
        tag: "Si pertenece a grupo de transición sin antecedente; no duplicar HA",
        eligible: false,
      },
      { id: "var12", v: "var", label: "12 meses · guardería / indicación", tag: "Solo si aplica" },
    );
  g.push({ name: history ? "Infancia · antecedente histórico" : "Esquema infantil por edad", rows, history, child: true });
  let adolescent = [];
  if (m === null || m >= 120 || f.etapa === "Adolescente") {
    adolescent.push({
      id: "hpv1",
      v: "hpv",
      label: "VPH · dosis escolar / antecedente",
      tag: "Quinto de primaria o 11 años no escolarizados; adultos revisar antecedente y riesgo",
    });
    if (z.hiv === "Sí") {
      for (let i = 1; i <= 3; i++)
        adolescent.push({
          id: "hpvhiv" + i,
          v: "hpv",
          label: "VPH VIH · dosis " + i + " (" + ["0", "2", "6"][i - 1] + " meses)",
          tag: "11–49 años, verificar dosis previas y campaña",
        });
    }
    for (let i = 1; i <= 3; i++)
      adolescent.push({
        id: "hbRes" + i,
        v: "hb",
        label: "Hepatitis B rescate · dosis " + i,
        tag: "Solo si esquema previo insuficiente / indicación",
      });
    if (m === null || m < 600)
      adolescent.push({
        id: "srRes",
        v: "sr",
        label: "Sarampión / rubéola · rescate",
        tag: "13–49 años sin esquema; revisar campaña y antecedente",
      });
    for (let i = 1; i <= 3; i++)
      adolescent.push({
        id: "tdBase" + i,
        v: "td",
        label: "Td · serie primaria " + i,
        tag: "Solo si no hay esquema primario documentado; no duplicar infancia",
      });
    adolescent.push({
      id: "tdLast",
      v: "td",
      label: "Td · último refuerzo",
      tag: "Cada 10 años con primario completo; verificar fecha y heridas",
    });
  }
  if (adolescent.length) g.push({ name: "Adolescencia y adultez · rescate y refuerzos", rows: adolescent });
  let seasonal = [],
    flu = (m !== null && m >= 6 && m < 60) || isOlder || preg || risk || worker,
    cov = (m !== null && m >= 6 && m < 60) || isOlder || preg || risk;
  let olderChild = m !== null && m >= 60;
  let small = m !== null && m >= 6 && m < 60;
  let possible = m === null || adult || olderChild;
  if (flu || possible) {
    seasonal.push({
      id: "flu_" + season + "_1",
      v: "flu",
      label: "Influenza · temporada " + season,
      tag: flu ? "Grupo de referencia; confirmar campaña" : "Verificar indicación: no es universal para adultos sanos menores de 60",
      eligible: flu,
    });
    if (small)
      seasonal.push({
        id: "flu_" + season + "_2",
        v: "flu",
        label: "Influenza · segunda dosis de primovacunación",
        tag: "Solo si requiere serie inicial",
      });
  }
  if (cov || possible) {
    seasonal.push({
      id: "covid_" + season + "_1",
      v: "covid",
      label: "COVID-19 · temporada " + season,
      tag: cov
        ? "Grupo de referencia; confirmar campaña y producto"
        : "Verificar indicación: no es universal para adultos sanos menores de 60",
      eligible: cov,
    });
    if (small)
      seasonal.push({
        id: "covid_" + season + "_2",
        v: "covid",
        label: "COVID-19 · segunda dosis de serie inicial",
        tag: "Solo si requiere serie inicial y producto indicado",
      });
  }
  if (seasonal.length) g.push({ name: "Vacunas estacionales · " + season, rows: seasonal });
  if (isOlder || risk || (unknownRisk && adult))
    g.push({
      name: "Neumococo · edad y riesgo",
      rows: [
        {
          id: "pcvAdult",
          v: "pcv",
          label: "Neumococo · dosis previa / indicada",
          tag: isOlder ? "≥60 años: verificar dosis y tipo previos; no anual" : "Solo por indicación individual / riesgo",
        },
      ],
    });
  if (preg) {
    let w = Number(z.weeks),
      known = String(z.weeks ?? "").trim() !== "";
    g.push({
      name: "Embarazo actual",
      rows: [
        {
          id: "tdapPreg",
          v: "tdap",
          label: "Tdpa · este embarazo",
          tag:
            known && w < 20
              ? "Antes de ventana habitual"
              : known
                ? "Revisar desde semana 20, preferente 27–36"
                : "Registrar semanas para valorar",
          eligible: known && w >= 20,
        },
        {
          id: "rsvPreg",
          v: "rsv",
          label: "VSR · este embarazo",
          tag: !known
            ? "Registrar semanas"
            : w < 32
              ? "Ventana futura"
              : w <= 36
                ? "Ventana de referencia 32–36 semanas"
                : "Fuera de ventana indicada; consultar",
          eligible: known && w >= 32 && w <= 36,
        },
      ],
    });
  }
  if (z.showExtra === "Sí")
    g.push({
      name: "Otros biológicos y grupos especiales",
      rows: ["var", "zoster", "men", "rab", "tdap", "ha", "pcv", "hpv"].map((v) => ({
        id: "extra_" + v,
        v,
        label: vxInfo[v][0] + " · antecedente adicional",
        tag: "No universal; verificar indicación y producto",
      })),
    });
  return g;
}
function vxTdNote(d) {
  if (!d.date || !vxApplied("tdLast")) return "";
  let dt = new Date(d.date + "T00:00:00"),
    ref = c().f.fecha ? new Date(c().f.fecha + "T00:00:00") : new Date();
  if (!Number.isFinite(+dt) || dt > ref) return "Verificar fecha; no se puede interpretar.";
  let next = new Date(+dt);
  next.setFullYear(next.getFullYear() + 10);
  return (
    (ref >= next
      ? "Han transcurrido al menos diez años desde la fecha registrada."
      : "No han transcurrido diez años desde la fecha registrada.") +
    " Solo referencia para esquema primario completo; las heridas y condiciones especiales pueden modificar el criterio."
  );
}
function vxCard(row) {
  let { id, v, label, tag } = row,
    d = vxRec(id),
    info = vxInfo[v];
  let status = d.status || vxStates[0];
  return `<details class="vx-dose" data-vx="${id}"><summary><b>${esc(label)}</b> · ${esc(info[0])} <span class="vx-tag">${esc(status)}</span></summary><p class="note">${esc(tag)}</p>${id === "tdLast" && vxTdNote(d) ? `<p class="note">${esc(vxTdNote(d))}</p>` : ""}<div class="grid"><div><label>Estado de esta dosis</label><select onchange="vxSet('${id}','status',this.value)">${opt(vxStates, status)}</select></div><div><label>Fecha de aplicación (si consta)</label><input type="date" value="${esc(d.date || "")}" onchange="vxSet('${id}','date',this.value)"></div><div><label>Producto / marca / lote (opcional)</label><input value="${esc(d.product || "")}" oninput="vxSet('${id}','product',this.value)"></div><div><label>Fuente o evidencia</label><select onchange="vxSet('${id}','source',this.value)">${opt(["Sin registrar", "Cartilla / comprobante", "Expediente autorizado", "Paciente", "Cuidador", "Otra fuente"], d.source || "Sin registrar")}</select></div><div class="wide"><label>Reacción, fecha aproximada, observaciones y seguimiento</label><textarea oninput="vxSet('${id}','notes',this.value)">${esc(d.notes || "")}</textarea></div></div><p class="question">${esc(info[5])}</p><details><summary>Ficha de la vacuna: indicación, dosis, seguridad</summary><p><b>Protege contra:</b> ${esc(info[1])}</p><p><b>Esquema y vía:</b> ${esc(info[2])}</p><p><b>Reacciones:</b> ${esc(info[3])}</p><p><b>Precauciones:</b> ${esc(info[4])}</p>${link(vxRefs[info[6]], "Fuente del esquema / ficha")} · ${link(vxRefs.vis, "Seguridad y fichas informativas")} · ${link(vxRefs.manual, "Manual mexicano")}</details></details>`;
}
function vxGroup(g) {
  let count = g.rows.filter((r) => vxApplied(r.id)).length,
    body = `<p class="note">${count}/${g.rows.length} registros marcados como aplicados (incluye históricos y condicionales; no equivale a cobertura ni esquema completo).</p>`;
  if (g.child) {
    let ages = [...new Set(g.rows.map((r) => r.age))];
    body += ages
      .map(
        (a) =>
          `<details ${!g.history && a !== undefined && vxAge() !== null && vxAge() >= a ? "open" : ""}><summary><b>${a === undefined ? "Transición, rescate y situaciones específicas" : a === 0 ? "Nacimiento" : a === 48 ? "4 años" : a + " meses"}</b> · ${g.rows.filter((r) => r.age === a && vxApplied(r.id)).length}/${g.rows.filter((r) => r.age === a).length} aplicadas registradas</summary>${g.rows
            .filter((r) => r.age === a)
            .map(vxCard)
            .join("")}</details>`,
      )
      .join("");
  } else body += g.rows.map(vxCard).join("");
  return panel(g.name, body);
}
function vxField(k, label, opts) {
  return `<div><label>${esc(label)}</label><select onchange="vxContext('${k}',this.value)">${opt(["Sin registrar", ...opts], vx().context[k] || "Sin registrar")}</select></div>`;
}
function vxPanel() {
  let z = vx().context,
    m = vxAge(),
    f = c().f;
  let season = vxSeason();
  let groups = vxRows();
  return (
    heading(
      "Vacunación · México",
      "PVU 2026 y campaña invernal 2026–2027 · revisión educativa, no prescripción ni determinación automática de elegibilidad.",
    ) +
    panel(
      "Cómo preguntar sin repetir",
      `<p class="question">¿Qué recuerda de sus vacunas a lo largo de la vida? ¿Podemos revisar su cartilla o comprobantes? ¿Cuáles recibió recientemente y cómo se sintió después?</p><p>Si es adulto, primero registra el esquema infantil global. Desglosa solo si hay cartilla, duda, riesgo o rescate. En cada dosis distingue recuerdo de documento. Si no recuerda, registra desconocida; no asumir que falta. No repetir toda la lista si hay evidencia suficiente. Solicita permiso para verificar registros y deja las discrepancias para revisión.</p><p>Para reacciones: ¿Qué pasó después, cuánto tiempo tardó en aparecer y qué atención necesitó? La coincidencia temporal no demuestra causalidad. Dificultad respiratoria, hinchazón de garganta o colapso requieren atención urgente.</p>`,
    ) +
    panel(
      "Contexto y personalización",
      `<p><b>Etapa:</b> ${esc(f.etapa || "Sin registrar")} · <b>Edad:</b> ${m === null ? "No registrada" : esc((m / 12).toFixed(2) + " años")}. <button class="mini" onclick="go('ficha')">Editar identificación</button></p><div class="grid"><div><label>Edad en meses (opcional, útil en lactantes; prevalece sobre años)</label><input type="number" min="0" step="0.1" value="${esc(z.months ?? "")}" onchange="vxContext('months',this.value)"></div>${vxField("risk", "Factores de riesgo para vacunación (crónicos, inmunosupresión, etc.)", ["Sí", "No", "Desconocido"])}${vxField("worker", "Personal de salud / exposición ocupacional", ["Sí", "No", "Desconocido"])}${vxField("hiv", "VIH confirmado (solo si pertinente y autorizado)", ["Sí", "No", "Desconocido"])}${vxField("preg", "Embarazo actual (si no está marcado en etapa vital)", ["Sí", "No", "Desconocido"])}<div><label>Semanas de gestación, si corresponde</label><input type="number" min="0" max="45" step="1" value="${esc(z.weeks ?? "")}" onchange="vxContext('weeks',this.value)"></div><div><label>Temporada que se está registrando</label><select onchange="vxContext('season',this.value)">${opt(
        Array.from({ length: 12 }, (_, i) => 2020 + i + "-" + (2021 + i)),
        season,
      )}</select></div>${vxField("showExtra", "Mostrar vacunas especiales y complementarias", ["Sí", "No"])}</div><p class="question">Para personalizar sin repetir diagnósticos: revisa antecedentes ya registrados; pregunta solo si falta saber si tiene una condición de riesgo, trabaja en salud o cursa un embarazo.</p><p class="note">Para temporadas diferentes a 2026–2027, el registro es histórico o de seguimiento, no un calendario validado de esa temporada. Los esquemas de infancia cambiaron por cohorte. Las situaciones de rescate, alergia, embarazo, inmunosupresión, diálisis y exposición requieren revisión clínica.</p>`,
    ) +
    panel(
      "Resumen del esquema infantil (sin marcar dosis automáticamente)",
      `<div class="grid">${vxField("childSummary", "Esquema infantil referido / documentado", ["Completo documentado según cartilla de su cohorte", "Completo referido, sin documento", "Incompleto documentado", "Incompleto referido", "Desconocido", "No evaluado"])}<div><label>Fuente, cohorte y observaciones</label><textarea oninput="vx().context.childNote=this.value;persist()">${esc(z.childNote || "")}</textarea></div></div>${f.vacunas ? `<p class="note">Registro libre anterior conservado: ${esc(f.vacunas)}</p>` : ""}<p class="note">Si el esquema global está confirmado, puedes dejar el desglose sin registrar. No se rellenan dosis individuales por inferencia.</p>`,
    ) +
    groups.map(vxGroup).join("") +
    panel(
      "Otras dosis / vacunas históricas",
      `<p class="note">Registra productos, campañas, refuerzos previos, dosis de una gestación anterior u otras vacunas. No se consideran automáticamente indicadas.</p><div class="grid"><input id="vxOtherName" placeholder="Vacuna y número de dosis"><input id="vxOtherDate" type="date"><select id="vxOtherStatus">${opt(vxStates, vxStates[0])}</select><input id="vxOtherNote" placeholder="Fuente, producto, reacción o notas"></div><button onclick="vxExtra()">+ Agregar registro</button>${vx()
        .extra.map(
          (e, i) =>
            `<p>${esc([e.name, e.date, e.status, e.note].filter(Boolean).join(" · "))} <button class="mini" onclick="vx().extra.splice(${i},1);persist();renderMain()">Quitar</button></p>`,
        )
        .join("")}`,
    ) +
    panel(
      "Fuentes oficiales y seguridad",
      Object.entries(vxRefs)
        .filter(([k]) => !["interview", "sexual"].includes(k))
        .map(
          ([k, url]) =>
            `<p>${link(url, { pvu: "Lineamientos PVU 2026", cart: "Cartillas Nacionales 2026", winter: "Campaña invernal 2026–2027", hpv: "Campaña VPH 2026", manual: "Manual de vacunación 2021", vis: "CDC · información de vacunas (seguridad, no calendario mexicano)", bcg: "OMS · seguridad de BCG", amend: "Enmienda PVU 2026" }[k])}</p>`,
        )
        .join(""),
    ) +
    buttons()
  );
}
function vxExtra() {
  let name = $("vxOtherName").value.trim();
  if (!name) return toast("Registra el nombre.");
  vx().extra.push({ name, date: $("vxOtherDate").value, status: $("vxOtherStatus").value, note: $("vxOtherNote").value });
  persist();
  renderMain();
}
function vxExport() {
  let z = vx(),
    lookup = {};
  vxRows()
    .flatMap((g) => g.rows)
    .forEach((r) => (lookup[r.id] = r.label + " · " + vxInfo[r.v][0]));
  let a = [];
  if (z.context.childSummary) a.push("Esquema infantil: " + z.context.childSummary);
  if (z.context.childNote) a.push("Fuente / observaciones: " + z.context.childNote);
  for (let [k, d] of Object.entries(z.records)) {
    if (!Object.values(d).some((v) => String(v || "").trim())) continue;
    a.push(
      (lookup[k] ||
        (/^(flu|covid)_/.test(k)
          ? (k.startsWith("flu") ? "Influenza" : "COVID-19") + " · temporada " + k.split("_")[1] + " · dosis " + k.split("_")[2]
          : k)) +
        ": " +
        [d.status || "Sin registrar", d.date, d.product, d.source, d.notes].filter(Boolean).join(" · "),
    );
  }
  for (let e of z.extra) a.push([e.name, e.date, e.status, e.note].filter(Boolean).join(" · "));
  return a.join("\n") || "Sin registro individual de vacunación.";
}
