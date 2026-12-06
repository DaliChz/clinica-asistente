// v2-v3: guided fields, glossary, extra systems/regions/maneuvers, symptom cards, calculators.
// Classic script: shares globals with the other js/ files; load order matters (see index.html).
"use strict";
// v2: data extensions and guided registration (old keys retained for backup compatibility).
const guides = {};
const groups2 = {};
function addField(section, key, label, type = "text", opts = "", question = "") {
  fields[section].push([key, label, type, opts]);
  if (question) guides[key] = question;
  return key;
}
function group(section, title, keys) {
  (groups2[section] ??= []).push([title, keys]);
}
const familyConditions = [
  "Hipertensión arterial",
  "Diabetes mellitus",
  "Cardiopatías",
  "Enfermedad cerebrovascular",
  "Dislipidemias",
  "Obesidad",
  "Cáncer (tipo y edad)",
  "Anemia / trastornos hematológicos",
  "Nefropatías",
  "Enfermedad tiroidea",
  "Malformaciones / enfermedades hereditarias",
  "Trastornos psiquiátricos",
  "Enfermedades autoinmunes",
  "Tuberculosis / infecciones relevantes",
  "Otras enfermedades",
];
familyConditions.forEach((name, i) => {
  let k = "fam_" + i;
  addField("ahf", k, name, "select", "Presente|Negado por informante|Desconocido|No interrogado");
  addField(
    "ahf",
    k + "_detalle",
    "Parentesco, edad de diagnóstico y detalles",
    "area",
    "",
    "¿A quién de su familia le ocurrió, a qué edad y cómo evolucionó?",
  );
  group("ahf", name, [k, k + "_detalle"]);
});
let kin = addField(
  "ahf",
  "fam_compos",
  "Composición familiar y fallecimientos",
  "area",
  "",
  "Cuénteme sobre la salud de sus padres, hermanos, hijos y abuelos. ¿De qué fallecieron y a qué edad, si lo sabe?",
);
groups2.ahf.unshift(["Panorama familiar", [kin, "familia", "famneg"]]);
const alicia = [
  ["al_a", "A · Aparición / antigüedad", "¿Cuándo comenzó? ¿Qué estaba haciendo? ¿Cómo se inició?"],
  ["al_l", "L · Localización", "¿Dónde lo siente? Señale el lugar."],
  ["al_i", "I · Irradiación", "¿Hacia dónde se extiende o se desplaza?"],
  ["al_c", "C · Carácter", "¿Cómo describiría la sensación con sus propias palabras?"],
  ["al_int", "I · Intensidad", "¿Qué tan intenso es? Si corresponde, ¿cuánto del 0 al 10? ¿Qué actividades limita?"],
  ["al_at", "A · Atenuantes y agravantes", "¿Qué lo empeora o alivia? ¿Qué relación tiene con posición, esfuerzo, comida o reposo?"],
];
const pepa = [
  ["pe_pr", "Principio", "¿Cómo se encontraba antes de empezar? ¿Qué apareció primero y en qué circunstancias?"],
  ["pe_ev", "Evolución", "Cuénteme qué pasó después, en orden; ¿qué síntomas aparecieron o cambiaron?"],
  ["pe_tr", "Tratamientos y estudios previos", "¿Qué ha intentado, qué medicamentos recibió y qué ocurrió después?"],
  ["pe_ac", "Estado actual", "¿Cómo se siente ahora? ¿Qué síntomas persisten y cómo afectan su vida?"],
];
for (const [k, l, q] of [...alicia, ...pepa]) addField("motivo", k, l, "area", "", q);
group("motivo", "Motivo y narración inicial", ["mot", "pa"]);
group(
  "motivo",
  "PEPA · principio y evolución del padecimiento actual",
  pepa.map((a) => a[0]),
);
group(
  "motivo",
  "ALICIA · semiología del dolor (por síntoma, no forzar si no aplica)",
  alicia.map((a) => a[0]),
);
group("motivo", "Semiología adicional y redacción", [
  "inicio",
  "local",
  "caracter",
  "duracion",
  "modifica",
  "asoc",
  "evol",
  "impacto",
  "redaccion",
]);
const gyn = [
  ["g_men", "Menarca (primera menstruación), edad", "number", "", "¿A qué edad tuvo su primera menstruación?"],
  ["g_reg", "Ciclos regulares", "select", "Sí|No|Desconocido|No aplica", "¿Cómo suelen presentarse sus menstruaciones?"],
  [
    "g_interval",
    "Ritmo: intervalo entre menstruaciones (días)",
    "number",
    "",
    "¿Cuántos días suelen pasar entre el inicio de una menstruación y la siguiente?",
  ],
  ["g_dur", "Ritmo: duración del sangrado (días)", "number", "", "¿Cuántos días dura el sangrado?"],
  ["g_fum", "FUM (fecha de última menstruación)", "date", "", "¿Qué día comenzó su última menstruación?"],
  [
    "g_dolor",
    "Dismenorrea (dolor menstrual)",
    "select",
    "Ausente|Presente no incapacitante|Presente incapacitante|Desconocido|No aplica",
    "¿Cómo se siente durante la menstruación? ¿Qué actividades deja de hacer?",
  ],
  ["g_flujo", "Características del sangrado", "area", "", "¿Cómo es la cantidad, frecuencia, coágulos y cambios de protección?"],
  [
    "g_ivsa",
    "IVSA (inicio de vida sexual activa), edad",
    "number",
    "",
    "Con su permiso, ¿a qué edad inició su vida sexual, si corresponde?",
  ],
  ["g_parejas", "Número de parejas sexuales (si pertinente)", "number", "", "¿Qué antecedentes de parejas considera relevante compartir?"],
  ["g_g", "G · Gestaciones", "number", "", "¿Cuántos embarazos ha tenido, incluido el actual si corresponde?"],
  ["g_p", "P · Partos vaginales", "number", "", "¿Cuántos terminaron en parto vaginal?"],
  ["g_a", "A · Abortos / pérdidas (aclarar tipo)", "number", "", "¿Qué embarazos terminaron en pérdida o interrupción?"],
  ["g_c", "C · Cesáreas", "number", "", "¿Cuántos terminaron por cesárea?"],
  ["g_pap", "Fecha última citología cervical (Papanicolaou)", "date", "", "¿Cuándo fue su última prueba de citología cervical?"],
  ["g_papres", "Resultado citología / VPH", "text", "", "¿Qué resultado le comunicaron?"],
  ["g_plan", "Método de planificación familiar", "text", "", "¿Qué métodos utiliza o ha utilizado para prevenir embarazos?"],
  ["g_meno", "Menopausia, edad y síntomas (si aplica)", "text", "", "¿Qué cambios menstruales o síntomas ha tenido?"],
  ["g_comp", "Complicaciones obstétricas, ectópicos, hijos vivos", "area", "", "Cuénteme cómo evolucionó cada embarazo y su desenlace."],
];
for (const a of gyn) addField("repro", ...a);
addField(
  "repro",
  "g_patron",
  "Patrón menstrual referido",
  "select",
  "Sin alteraciones referidas|Oligomenorrea (menstruaciones infrecuentes)|Polimenorrea (menstruaciones frecuentes)|Sangrado abundante|Amenorrea (ausencia de menstruación)|Otro / por caracterizar|Desconocido|No aplica",
  "¿Cada cuánto ocurre el sangrado y cómo describiría su cantidad?",
);
group("repro", "Antecedentes ginecológicos · formato base", [...gyn.slice(0, 7).map((a) => a[0]), "g_patron"]);
group("repro", "Vida sexual y planificación", ["g_ivsa", "g_parejas", "sexual", "g_plan"]);
group("repro", "Gestas, partos, abortos y cesáreas", ["g_g", "g_p", "g_a", "g_c", "g_comp"]);
group("repro", "Prevención y menopausia", ["g_pap", "g_papres", "g_meno", "prevencion"]);
group("repro", "Antecedentes por etapa vital", ["andro", "perinatal", "desarrollo", "geria", "embarazo"]);
group("repro", "Notas complementarias / registros anteriores", ["menstrual", "obst"]);
const extraFields = {
  apnp: [
    ["higiene", "Higiene personal y bucodental", "¿Cómo es su rutina de higiene?"],
    ["suenio", "Sueño y descanso", "¿Cómo duerme y cómo se siente al despertar?"],
    ["agua", "Agua y saneamiento", "¿De dónde obtiene agua y cómo elimina residuos?"],
    ["dieta", "Frecuencia de alimentos y restricciones", "Descríbame lo que come y bebe en un día habitual."],
  ],
  app: [
    ["infecciones", "Infecciones previas / tuberculosis", "¿Qué infecciones importantes ha tenido y qué tratamiento recibió?"],
    ["saludmental", "Salud mental y tratamientos", "¿Cómo ha estado su salud emocional y qué apoyos ha recibido?"],
    ["prevmed", "Prevención y tamizajes", "¿Qué revisiones preventivas le han realizado y qué resultados obtuvo?"],
  ],
};
for (const [s, a] of Object.entries(extraFields)) for (const [k, l, q] of a) addField(s, k, l, "area", "", q);
group("apnp", "Hábitos y alimentación", ["alimenta", "dieta", "actividad", "suenio", "higiene", "tabaco", "alcohol", "sust"]);
group("apnp", "Vivienda y ambiente", ["vivienda", "agua", "mascotas", "ocupacional"]);
group("apnp", "Prevención y contexto social", ["vacunas", "social"]);
group("app", "Enfermedades y prevención", ["infancia", "cronicas", "infecciones", "its", "saludmental", "prevmed", "otrosapp"]);
group("app", "Procedimientos y eventos", ["hospital", "cirugia", "transfusion", "trauma"]);
group("app", "Alergias y grupo sanguíneo", ["alergias", "grupo"]);
Object.assign(guides, {
  alias: "Asigna un código ficticio, no preguntes ni registres identificadores reales.",
  edad: "¿Qué edad tiene?",
  sexo: "Registre el dato pertinente para la valoración, sin suponerlo.",
  interrog: "Identifica quién aporta los datos y sus limitaciones.",
  informante: "¿Quién nos puede contar lo sucedido y qué relación tiene con el paciente?",
  ocupacion: "¿A qué se dedica y cómo es su jornada habitual?",
  civil: "¿Con quién vive y quién le brinda apoyo?",
  idioma: "¿En qué idioma prefiere comunicarse? ¿Qué apoyo necesita?",
  contexto: "¿Qué aspectos de su entorno o creencias debemos considerar en su atención?",
  mot: "¿Qué le trae hoy a consulta? ¿Qué es lo que más le preocupa?",
  pa: "Cuénteme desde el principio lo que ha sucedido, sin interrumpir al inicio.",
  inicio: "¿Cuándo notó por primera vez el problema?",
  local: "¿Dónde empezó y hacia dónde se extendió?",
  caracter: "¿Cómo lo describiría y cuánto le molesta?",
  duracion: "¿Cuánto dura cada episodio y con qué frecuencia aparece?",
  modifica: "¿Qué lo empeora o mejora?",
  asoc: "¿Qué otras molestias aparecen antes, durante o después?",
  evol: "¿Cómo ha cambiado desde entonces y qué ha hecho para tratarlo?",
  impacto: "¿Cómo ha afectado sus actividades y qué le preocupa?",
  redaccion: "Redacta cronológicamente en tercera persona, solo con datos confirmados.",
  familia: "¿Qué enfermedades importantes han tenido sus familiares?",
  famneg: "Registra solo las enfermedades preguntadas y explícitamente negadas o desconocidas.",
  alimenta: "¿Cómo es su alimentación habitual y qué cambios ha notado?",
  actividad: "¿Cómo es un día habitual de actividad, ejercicio y descanso?",
  tabaco: "¿Qué productos de tabaco ha usado, cuánto y durante qué periodos?",
  alcohol: "¿Qué bebidas consume, en qué cantidad y con qué frecuencia?",
  sust: "¿Qué otras sustancias o productos utiliza? Preguntar sin juicio.",
  vivienda: "¿Cómo es su vivienda, cuántas personas viven allí y con qué servicios cuenta?",
  mascotas: "¿Con qué animales convive y qué cuidados reciben?",
  vacunas: "¿Qué vacunas recuerda haber recibido? ¿Cuenta con cartilla?",
  ocupacional: "¿A qué sustancias, ruido, polvo, viajes o contactos ha estado expuesto?",
  social: "¿Qué dificultades encuentra para obtener atención, alimentación o apoyo?",
  infancia: "¿Qué enfermedades recuerda de su infancia y qué secuelas quedaron?",
  cronicas: "¿Qué enfermedades le han diagnosticado, cuándo y cómo las controla?",
  hospital: "¿Por qué motivos ha estado hospitalizado y cuándo?",
  cirugia: "¿Qué operaciones le han realizado y cómo fue su recuperación?",
  transfusion: "¿En qué circunstancias recibió sangre y qué reacciones presentó?",
  trauma: "¿Qué lesiones o fracturas importantes ha tenido?",
  its: "Con permiso, ¿qué infecciones de transmisión sexual le han diagnosticado?",
  alergias: "¿Qué sustancias o medicamentos le han causado alguna reacción? ¿Qué ocurrió?",
  grupo: "¿Qué grupo sanguíneo le han informado y cómo se documentó?",
  otrosapp: "¿Qué otro antecedente considera importante?",
  sexual: "Con permiso y privacidad, ¿qué aspectos de su salud sexual le preocupan? ¿Cómo se protege?",
  andro: "¿Qué cambios ha notado en su función sexual, testículos o micción?",
  perinatal: "Cuénteme cómo transcurrieron el embarazo, parto y primeros días.",
  desarrollo: "¿Cómo ha evolucionado su crecimiento, alimentación, habilidades y escolaridad?",
  geria: "¿Cómo realiza sus actividades habituales y qué cambios o caídas ha tenido?",
  embarazo: "¿Cómo ha evolucionado el embarazo, qué controles ha tenido y qué molestias presenta?",
  labs: "¿Qué estudios le hicieron y qué resultados le explicaron?",
  gab: "¿Qué estudios de imagen o gabinete le realizaron?",
  tratprev: "¿Qué tratamientos recibió y qué cambios observó?",
  otrosprof: "¿Qué le han informado otros profesionales?",
  problemas: "Enumera hallazgos y problemas, con evidencia y prioridad.",
  sindromes: "Agrupa hallazgos compatibles; separa sospechas de datos confirmados.",
  diferenciales: "¿Qué diagnósticos explicarían los hallazgos? ¿Qué datos apoyan o contradicen cada uno?",
  dx: "Registra impresión revisada, no una conclusión automática.",
  pron: "Justifica pronóstico con hallazgos y supervisión.",
  plan: "¿Qué estudios cambiarían la decisión clínica y por qué?",
  manejo: "Registra únicamente indicaciones verificadas por supervisor.",
  seguimiento: "¿Qué debe vigilar, cuándo volver y qué barreras existen?",
  s: "¿Qué cambios refiere desde la consulta anterior?",
  o: "Registra mediciones y hallazgos observados.",
  a: "Actualiza problemas e hipótesis con evidencia.",
  p: "Documenta el plan revisado y seguimiento.",
});
const gloss = {
  Astenia: "sensación de falta de energía",
  Adinamia: "disminución de fuerza o iniciativa para moverse",
  Anorexia: "disminución del apetito",
  Prurito: "comezón",
  Diaforesis: "sudoración abundante",
  Equimosis: "manchas por sangre extravasada bajo la piel",
  Adenopatías: "alteraciones de ganglios linfáticos",
  Síncope: "pérdida transitoria de conciencia con recuperación espontánea",
  Vértigo: "sensación de movimiento propio o del entorno",
  Parestesias: "hormigueo o sensación anormal",
  Diplopía: "visión doble",
  Fotofobia: "molestia ante la luz",
  Hipoacusia: "disminución de audición",
  Tinnitus: "percepción de zumbidos sin estímulo externo",
  Otalgia: "dolor de oído",
  Otorrea: "secreción del oído",
  Rinorrea: "secreción nasal",
  Epistaxis: "sangrado nasal",
  Odinofagia: "dolor al tragar",
  Disfonía: "alteración de la voz",
  Disfagia: "dificultad para tragar",
  Xerostomía: "sensación de boca seca",
  Mastalgia: "dolor mamario",
  Expectoración: "expulsión de secreciones respiratorias",
  Hemoptisis: "expulsión de sangre al toser",
  Disnea: "sensación de dificultad respiratoria",
  Sibilancias: "ruidos respiratorios agudos tipo silbido",
  "Dolor pleurítico": "dolor que empeora con inspiración o tos",
  Ortopnea: "disnea al acostarse que mejora al incorporarse",
  "Disnea paroxística nocturna": "episodios de disnea que despiertan al paciente",
  Edema: "aumento de líquido en tejidos",
  Claudicación: "dolor de extremidad al esfuerzo que cede con reposo",
  Melena: "heces negras alquitranadas por sangre digerida",
  Hematemesis: "vómito de sangre",
  Hematoquecia: "emisión de sangre roja por recto",
  Ictericia: "coloración amarillenta por aumento de bilirrubina",
  Pirosis: "ardor retroesternal",
  Disuria: "dolor o ardor al orinar",
  Hematuria: "sangre en orina",
  Polaquiuria: "aumento de frecuencia miccional",
  Nocturia: "despertar del sueño para orinar",
  Oliguria: "disminución del volumen urinario",
  Poliuria: "aumento del volumen urinario",
  Dispareunia: "dolor asociado a relaciones sexuales",
  Artralgia: "dolor articular",
  Mialgia: "dolor muscular",
  Tumefacción: "aumento de volumen",
  Polidipsia: "sed excesiva",
  Polifagia: "hambre excesiva",
  Hirsutismo: "crecimiento de pelo terminal con patrón androgénico",
  Amenorrea: "ausencia de menstruación",
  Dismenorrea: "dolor menstrual",
  Leucorrea: "flujo vaginal blanquecino",
  Tenesmo: "sensación persistente de evacuación incompleta",
  Disquecia: "dificultad o dolor al defecar",
  Acúfenos: "percepción de sonidos sin fuente externa",
  Nistagmo: "movimientos oculares involuntarios",
  Ataxia: "alteración de coordinación",
  Disartria: "dificultad para articular palabras",
  Afasia: "alteración adquirida del lenguaje",
  Anosmia: "pérdida del olfato",
  Ageusia: "pérdida del gusto",
  Petequias: "pequeñas manchas hemorrágicas que no blanquean a presión",
  Cianosis: "coloración azulada de piel o mucosas",
  Palidez: "disminución visible de la coloración",
  Alopecia: "pérdida de cabello",
  Bocio: "aumento de tamaño tiroideo",
  Ascitis: "líquido libre en cavidad peritoneal",
  Hepatomegalia: "aumento de tamaño del hígado",
  Esplenomegalia: "aumento de tamaño del bazo",
  Fóvea: "depresión persistente tras presionar tejido edematoso",
  Crepitantes: "ruidos respiratorios discontinuos",
  Roncus: "ruidos respiratorios graves continuos",
  Timpanismo: "sonido de percusión asociado a gas",
  Matidez: "sonido de percusión apagado",
  Anisocoria: "pupilas de diferente tamaño",
  Ptosis: "descenso del párpado superior",
  Exoftalmos: "protrusión del globo ocular",
  Disestesia: "sensación anormal desagradable",
  Hiperalgesia: "respuesta aumentada a estímulo doloroso",
  Alodinia: "dolor ante estímulo normalmente no doloroso",
  Hemiparesia: "debilidad de un lado del cuerpo",
  Hemiplejia: "parálisis de un lado del cuerpo",
  Anuria: "producción de orina ausente o mínima",
  Enuresis: "micción involuntaria durante el sueño",
  Urgencia: "deseo súbito difícil de posponer",
  Orquialgia: "dolor testicular",
  Ginecomastia: "crecimiento de tejido glandular mamario",
  Galactorrea: "secreción láctea fuera del contexto fisiológico",
  Melanoniquia: "pigmentación oscura de la uña",
  Onicólisis: "separación de la lámina ungueal",
  Xerosis: "sequedad cutánea",
  Urticaria: "ronchas transitorias usualmente pruriginosas",
  Fasciculaciones: "contracciones visibles de pequeñas unidades musculares",
  Hipotonía: "disminución del tono muscular",
  Hipertonía: "aumento del tono muscular",
  Rigidez: "resistencia al movimiento pasivo",
  Bradicinesia: "lentitud de movimiento",
  Dispepsia: "molestias relacionadas con región epigástrica",
  Regurgitación: "retorno de contenido sin esfuerzo de vómito",
  Esteatorrea: "exceso de grasa en heces",
  Acolia: "heces muy claras por falta de pigmentos biliares",
  Coluria: "orina oscura por bilirrubina conjugada",
  Disgeusia: "alteración del gusto",
  Halitosis: "mal olor del aliento",
  Trismus: "limitación de apertura bucal",
  Sialorrea: "exceso de saliva",
  Estridor: "ruido respiratorio agudo de vía aérea superior",
  Apnea: "pausa respiratoria",
  Taquipnea: "aumento de frecuencia respiratoria",
  Bradipnea: "disminución de frecuencia respiratoria",
  Taquicardia: "aumento de frecuencia cardiaca",
  Bradicardia: "disminución de frecuencia cardiaca",
  Palpitaciones: "percepción consciente del latido",
  Disautonomía: "alteración de regulación autonómica",
  Lipotimia: "sensación de desvanecimiento sin pérdida completa de conciencia",
  Acrocianosis: "coloración azulada distal",
  Fotopsias: "destellos luminosos",
  Miodesopsias: "manchas flotantes en el campo visual",
  Amaurosis: "pérdida visual",
  Otorragia: "sangrado del oído",
  Oligomenorrea: "menstruaciones infrecuentes",
  Polimenorrea: "menstruaciones demasiado frecuentes",
};
Object.assign(gloss, {
  Angioedema: "hinchazón profunda de piel o mucosas",
  Varices: "venas dilatadas y tortuosas",
  "Rigidez matutina": "dificultad de movimiento al despertar",
  "Tumefacción articular": "aumento de volumen de una articulación",
  "Debilidad focal": "pérdida de fuerza en una región",
  "Secreción genital": "salida de líquido por genitales",
  "Disfunción eréctil": "dificultad para lograr o mantener erección",
});
function showTerms(q) {
  $("termList").innerHTML =
    terms
      .filter(([a, b]) => norm(a + " " + b).includes(norm(q)))
      .map(([a, b]) => `<p>${esc(a)} → <strong>${esc(b)}</strong></p>`)
      .join("") || "Sin coincidencias.";
}
function termLabel(s) {
  return gloss[s] ? s + " (" + gloss[s] + ")" : s;
}
for (const [term, meaning] of Object.entries(gloss)) {
  terms.push([norm(meaning), term + " (" + meaning + ")"]);
}
terms.push(
  ["se despierta para orinar", "Nocturia (despertar para orinar)"],
  ["se le duerme la mano", "Parestesia (sensación anormal; confirmar)"],
  ["se le hinchan los pies", "Posible edema (acumulación de líquido; confirmar)"],
  ["se desmaya", "Posible síncope (pérdida transitoria de conciencia; caracterizar)"],
  ["ardor en el pecho", "Posible pirosis (ardor retroesternal; descartar otras causas)"],
  ["le cuesta respirar", "Disnea (dificultad respiratoria)"],
  ["se le cae el cabello", "Alopecia (pérdida de cabello)"],
  ["no le baja", "Amenorrea (ausencia de menstruación; confirmar contexto)"],
  ["le duele la regla", "Dismenorrea (dolor menstrual)"],
  ["sangre al evacuar", "Sangrado rectal (caracterizar aspecto y origen)"],
);
const addedRos = {
  "Inmunológico / alérgico": "Urticaria|Angioedema|Infecciones recurrentes|Reacciones a medicamentos o alimentos",
  "Vascular periférico": "Cambios de color distal|Frialdad de extremidades|Úlceras|Dolor al caminar|Varices",
  "Sueño y función": "Somnolencia diurna|Ronquidos|Pausas respiratorias observadas|Limitación de actividades",
  Hepatobiliar: "Coluria|Acolia|Prurito|Ictericia",
  Anorrectal: "Tenesmo|Disquecia|Prurito anal|Sangrado rectal|Incontinencia fecal",
};
Object.assign(ros, addedRos);
ros.Neurológico += "|Ataxia|Disartria|Afasia|Alteración de sensibilidad|Temblor";
ros.Ojos += "|Fotopsias|Miodesopsias|Amaurosis";
ros["Nariz y garganta"] += "|Anosmia|Ageusia";
ros["Genital / reproductor"] += "|Amenorrea|Dismenorrea|Leucorrea|Galactorrea|Alteración de libido";
ros.Gastrointestinal += "|Dispepsia|Regurgitación|Esteatorrea";
ros.Endocrino += "|Bocio|Galactorrea";
const rosQuestions = {
  "Estado general": "¿Cómo ha cambiado su energía, apetito, peso o temperatura últimamente?",
  "Piel y tegumentos": "¿Qué cambios ha notado en su piel, uñas o cabello?",
  "Hematológico / linfático": "¿Qué cambios ha notado en sangrados, moretones o bolitas?",
  Neurológico: "¿Qué cambios ha notado en fuerza, sensibilidad, equilibrio, memoria o conciencia?",
  Ojos: "¿Cómo ha cambiado su visión o la comodidad de sus ojos?",
  Oídos: "¿Cómo escucha y qué molestias nota en sus oídos?",
  "Nariz y garganta": "¿Qué cambios ha notado al respirar por la nariz, hablar, o tragar?",
  "Dental / boca": "¿Cómo se encuentra su boca, dientes y encías?",
  Mamas: "Con su permiso, ¿qué cambios o molestias ha notado en sus mamas?",
  Respiratorio: "¿Cómo respira en reposo y durante sus actividades? ¿Qué molestias aparecen?",
  Cardiovascular: "¿Qué siente en el pecho o al realizar esfuerzo? ¿Qué cambios nota en sus piernas?",
  Gastrointestinal: "¿Cómo ha estado su digestión, apetito y hábito de evacuación?",
  Urinario: "¿Cómo ha cambiado la forma, cantidad o frecuencia con que orina?",
  "Genital / reproductor": "Con su permiso y privacidad, ¿qué cambios ha notado en su salud genital o sexual?",
  "Músculo esquelético": "¿Qué molestias nota al moverse y qué actividades le cuestan?",
  Endocrino: "¿Qué cambios ha notado en sed, apetito, peso, temperatura o vello?",
  Psiquiátrico:
    "¿Cómo ha estado su ánimo, sueño, concentración y vida cotidiana? Ante preocupación por autolesión, preguntar directamente y activar supervisión.",
  "Inmunológico / alérgico": "¿Qué reacciones ha tenido ante alimentos, medicamentos o exposiciones?",
  "Vascular periférico": "¿Qué cambios nota en la temperatura, color o molestias de sus extremidades?",
  "Sueño y función": "¿Cómo duerme, descansa y realiza sus actividades diarias?",
  Hepatobiliar: "¿Qué cambios ha notado en el color de ojos, orina o evacuaciones?",
  Anorrectal: "¿Cómo son sus evacuaciones y qué molestias tiene antes, durante o después?",
  Otros: "¿Qué otra molestia no hemos comentado?",
};
const addedRegions = [
  "Vascular periférico",
  "Columna vertebral",
  "Piel, pelo y uñas",
  "Estado mental y cognición",
  "Renal y urinario",
  "Obstétrica",
  "Pediátrica / neonatal",
];
regions.push(...addedRegions);
const exGuide = {
  "Apariencia general y piel":
    "Estado de conciencia, facies (expresión facial), postura, hidratación, nutrición, color, marcha y dificultad respiratoria.",
  Ganglios:
    "Cervicales, supraclaviculares, axilares e inguinales según indicación. Describir sitio, tamaño, consistencia, movilidad y dolor.",
  "Cráneo y cara": "Simetría, forma, cuero cabelludo, lesiones y dolor; no comprimir áreas de trauma.",
  Ojos: "Agudeza visual, campos, pupilas, movimientos, conjuntivas, escleras y fondo de ojo si capacitado.",
  Oídos: "Pabellón, conducto, tímpano y audición.",
  "Boca, nariz y garganta": "Mucosas, dientes, encías, lengua, paladar, orofaringe y fosas nasales.",
  "Cuello y tiroides": "Movilidad, tráquea, masas, ganglios, tiroides y yugulares.",
  Mamas: "Solo con indicación, consentimiento, privacidad y acompañante según protocolo.",
  "Tórax y pulmones": "Inspección, palpación, percusión y auscultación comparativa.",
  "Cardiovascular y pulsos": "Precordio, ruidos, soplos, pulsos periféricos, perfusión y yugulares.",
  Abdomen: "Inspección, auscultación, percusión y palpación. Localizar hallazgos por regiones.",
  "Extremidades y músculo esquelético": "Inspección, palpación, movilidad activa y pasiva, fuerza, simetría, dolor.",
  Neurológico: "Conciencia, pares craneales, fuerza, tono, reflejos, sensibilidad, coordinación y marcha.",
  Genitales: "Examen dirigido, consentimiento específico y supervisión; registrar si se difiere.",
  Rectal: "Solo si está indicado, con consentimiento y supervisor.",
  "Vascular periférico": "Pulsos, temperatura, llenado capilar, color, edema y lesiones.",
  "Columna vertebral": "Alineación, movilidad, dolor y exploración neurológica dirigida.",
  "Piel, pelo y uñas": "Lesión primaria, distribución, tamaño, bordes, color, superficie, mucosas y anexos.",
  "Estado mental y cognición": "Apariencia, conducta, orientación, atención, lenguaje, afecto y pensamiento.",
  "Renal y urinario": "Dolor lumbar, ángulos costovertebrales, distensión suprapúbica.",
  Obstétrica: "Exploración por personal capacitado según edad gestacional y contexto, con consentimiento.",
  "Pediátrica / neonatal": "Adaptar a edad, cooperación, crecimiento, desarrollo y signos vitales pediátricos.",
};
function addM(r, n, m, p, t, i, c, s = "stan") {
  maneuvers.push([r, n, m, p, t, i, c, s]);
}
const M = [
  [
    "Piel, pelo y uñas",
    "Descripción de lesiones",
    "Luz, regla",
    "Exponer solo zona necesaria",
    "Inspecciona y mide lesión; describe si es plana, elevada, sólida o con líquido; localiza distribución.",
    "Mácula (cambio de color plano), pápula (elevación pequeña), vesícula (líquido), placa (elevación extensa).",
    "No manipular lesiones infecciosas sin protección.",
  ],
  [
    "Piel, pelo y uñas",
    "Vitropresión",
    "Lámina transparente",
    "Sentado",
    "Presiona suavemente una lesión eritematosa con superficie transparente limpia y observa si desaparece el color.",
    "El blanqueamiento orienta a vasodilatación; ausencia puede sugerir extravasación de sangre.",
    "No aplicar en heridas ni retrasar atención ante púrpura con fiebre.",
  ],
  [
    "Piel, pelo y uñas",
    "Inspección ungueal y acropaquia",
    "Luz",
    "Manos relajadas",
    "Compara uñas, curvatura y lecho; enfrenta dorsos de falanges distales para observar ventana de Schamroth.",
    "Pérdida de ventana orienta a acropaquia (dedos en palillo de tambor).",
    "No concluye enfermedad pulmonar por sí sola.",
  ],
  [
    "Cráneo y cara",
    "Inspección y palpación craneofacial",
    "Manos y luz",
    "Sentado",
    "Observa simetría, forma, lesiones y cuero cabelludo; palpa suavemente si no hay traumatismo.",
    "Describe deformidad, dolor, masa o alopecia.",
    "Evita presión sobre lesión o sospecha de fractura.",
  ],
  [
    "Ojos",
    "Agudeza visual (Snellen)",
    "Cartilla, oclusor",
    "Distancia indicada por la cartilla",
    "Evalúa cada ojo por separado, con corrección habitual; registra línea más pequeña leída y distancia.",
    "Disminución requiere caracterización; registrar con/sin corrección.",
    "No presionar el ojo cubierto.",
  ],
  [
    "Ojos",
    "Campos visuales por confrontación",
    "Manos",
    "Frente a frente",
    "Ocluye ojos opuestos; pide fijar mirada y compara percepción de dedos desde cuadrantes periféricos.",
    "Asimetrías orientan a defectos campimétricos.",
    "Prueba de cribado, no sustituye campimetría.",
  ],
  [
    "Ojos",
    "Respuesta de acomodación y convergencia",
    "Blanco cercano",
    "Sentado",
    "Pide alternar mirada lejana y cercana; observa convergencia y constricción pupilar.",
    "Respuesta cercana bilateral; alteraciones requieren evaluación.",
    "No forzar si hay dolor.",
  ],
  [
    "Ojos",
    "Fondo de ojo directo",
    "Oftalmoscopio",
    "Sentado, luz reducida",
    "Con supervisión, busca reflejo rojo, disco óptico y vasos; registra lo visualizado.",
    "Describe papila, vasos y retina; si no se observa, anota no valorable.",
    "No dilatar pupilas sin indicación y autorización.",
  ],
  [
    "Oídos",
    "Otoscopia",
    "Otoscopio y espéculo",
    "Sentado",
    "Inspecciona pabellón; con técnica de tracción apropiada a edad, introduce espéculo bajo visión directa y observa conducto y tímpano.",
    "Describe cerumen, secreción, color, integridad y referencias timpánicas.",
    "No introducir a ciegas ni forzar si dolor o cuerpo extraño.",
  ],
  [
    "Oídos",
    "Prueba de voz susurrada",
    "Sin equipo",
    "Sentado",
    "Evalúa cada oído por separado, en ambiente tranquilo, evitando lectura labial; compara respuesta.",
    "Dificultad orienta a pérdida auditiva.",
    "No sustituye audiometría.",
  ],
  [
    "Boca, nariz y garganta",
    "Inspección orofaríngea",
    "Luz, abatelenguas",
    "Sentado",
    "Pide abrir boca, observa dientes, encías, lengua y paladar; pide decir ah y observa elevación del paladar.",
    "Describe lesiones, exudado, asimetría y movilidad.",
    "No provocar reflejo nauseoso innecesariamente; si sospecha obstrucción de vía aérea, no manipular.",
  ],
  [
    "Boca, nariz y garganta",
    "Permeabilidad nasal",
    "Luz",
    "Sentado",
    "Inspecciona narinas y solicita respirar suavemente por cada una, ocluyendo la opuesta si tolera.",
    "Asimetría orienta a obstrucción; describe secreciones.",
    "No realizar si trauma nasal inestable.",
  ],
  [
    "Cuello y tiroides",
    "Posición de tráquea",
    "Manos",
    "Sentado, cuello neutro",
    "Identifica escotadura esternal y compara espacios a cada lado de la tráquea mediante palpación suave.",
    "Desviación requiere correlación con hallazgos torácicos y cervicales.",
    "No comprimir vía aérea.",
  ],
  [
    "Cuello y tiroides",
    "Palpación anterior de tiroides",
    "Manos",
    "Frente al paciente",
    "Identifica istmo y lóbulos; palpa suavemente mientras deglute, si es seguro; compara lados.",
    "Valora tamaño, consistencia, dolor y nódulos.",
    "No forzar deglución ni comprimir cuello.",
  ],
  [
    "Cuello y tiroides",
    "Auscultación tiroidea",
    "Estetoscopio",
    "Sentado",
    "Si hay bocio o sospecha de hipervascularidad, ausculta suavemente ambos lóbulos.",
    "Soplo puede orientar a aumento del flujo sanguíneo.",
    "No comprimir carótidas.",
  ],
  [
    "Ganglios",
    "Cadenas axilares e inguinales",
    "Manos",
    "Brazo relajado o supino",
    "Con permiso y privacidad, palpa grupos axilares e inguinales según indicación; compara lados.",
    "Describe tamaño, movilidad, consistencia y sensibilidad.",
    "Evita heridas y respeta consentimiento.",
  ],
  [
    "Tórax y pulmones",
    "Frémito vocal táctil",
    "Manos",
    "Sentado",
    "Coloca borde cubital de manos en puntos simétricos mientras repite una frase; compara vibraciones.",
    "Puede aumentar con consolidación y disminuir con derrame o neumotórax; correlacionar.",
    "No realizar si dificulta respirar.",
    "lung",
  ],
  [
    "Tórax y pulmones",
    "Broncofonía, egofonía y pectoriloquia",
    "Estetoscopio",
    "Sentado",
    "Compara transmisión de voz hablada y susurrada en zonas simétricas; para egofonía escucha cambio nasal de vocal.",
    "Transmisión aumentada puede orientar a consolidación; egofonía también cerca de derrame.",
    "No son diagnósticos aislados.",
    "lung",
  ],
  [
    "Tórax y pulmones",
    "Amplexión y amplexación",
    "Manos",
    "Sentado",
    "Coloca manos simétricamente en tórax posterior y lateral; observa desplazamiento durante inspiración.",
    "Asimetría sugiere reducción de expansión de un lado.",
    "Evita compresión y zonas de trauma.",
    "lung",
  ],
  [
    "Cardiovascular y pulsos",
    "Choque de punta (impulso apical)",
    "Manos",
    "Supino o lateral izquierdo si tolera",
    "Palpa precordio y localiza impulso apical; registra espacio intercostal, línea y extensión.",
    "Desplazamiento o amplitud alterada requieren contexto.",
    "No forzar posición.",
  ],
  [
    "Cardiovascular y pulsos",
    "Auscultación con cambios de posición",
    "Estetoscopio",
    "Decúbito lateral izquierdo y sentado si tolera",
    "Escucha foco mitral en lateral izquierdo y borde esternal con paciente inclinado hacia delante cuando esté indicado.",
    "Puede hacer más audibles ciertos soplos y ruidos; describe fase e irradiación.",
    "Evitar si inestable o intolerante.",
  ],
  [
    "Cardiovascular y pulsos",
    "Pulso radial y comparación periférica",
    "Reloj, manos",
    "Reposo",
    "Palpa radial y compara simetría, frecuencia, amplitud y ritmo; evalúa otros pulsos según indicación.",
    "Déficit, irregularidad o asimetría requieren corroboración.",
    "No palpar ambas carótidas simultáneamente.",
  ],
  [
    "Vascular periférico",
    "Llenado capilar",
    "Reloj",
    "Extremidad a temperatura adecuada",
    "Presiona lecho ungueal hasta blanquear y suelta; mide tiempo de retorno de color.",
    "Retorno prolongado puede orientar a hipoperfusión; temperatura modifica resultado.",
    "No usar como único criterio.",
  ],
  [
    "Vascular periférico",
    "Pulsos pedio y tibial posterior",
    "Manos",
    "Supino",
    "Palpa dorso del pie y región posterior al maléolo medial; compara ambos lados.",
    "Disminución o ausencia requiere corroboración y contexto vascular.",
    "Evitar presión sobre heridas.",
  ],
  [
    "Vascular periférico",
    "Edema y cambios venosos",
    "Manos",
    "Sentado o supino",
    "Inspecciona varices, coloración, úlceras y edema; compara perímetros si indicado.",
    "Edema unilateral agudo con dolor requiere evaluación; no descarta trombosis con maniobras.",
    "No usar signo de Homans para descartar trombosis.",
  ],
  [
    "Abdomen",
    "Percusión por nueve regiones",
    "Manos",
    "Supino",
    "Percute suavemente cada región y compara timpanismo y matidez; describe localización.",
    "Gas suele producir timpanismo; órganos sólidos o líquido, matidez.",
    "Evitar áreas muy dolorosas.",
  ],
  [
    "Abdomen",
    "Punto de McBurney",
    "Manos",
    "Supino",
    "Localiza unión del tercio lateral con dos tercios mediales de línea entre espina ilíaca anterosuperior derecha y ombligo; palpa suavemente si indicado.",
    "Dolor localizado puede orientar a apendicitis; no la confirma.",
    "No repetir maniobras dolorosas ni retrasar evaluación.",
  ],
  [
    "Abdomen",
    "Rovsing",
    "Manos",
    "Supino",
    "Aplica palpación suave en cuadrante inferior izquierdo y pregunta dónde aparece dolor.",
    "Dolor referido a cuadrante inferior derecho puede orientar a irritación peritoneal.",
    "No forzar en abdomen agudo.",
  ],
  [
    "Abdomen",
    "Psoas",
    "Sin equipo",
    "Supino o lateral según técnica",
    "Con supervisión, solicita flexión de cadera derecha contra resistencia suave o extensión pasiva en lateral si tolera.",
    "Dolor abdominal derecho puede orientar a irritación del psoas.",
    "Evitar lesión de cadera, trauma o dolor intenso.",
  ],
  [
    "Abdomen",
    "Obturador",
    "Sin equipo",
    "Supino",
    "Con cadera y rodilla derechas flexionadas, rota suavemente la cadera hacia dentro si está indicado.",
    "Dolor hipogástrico puede orientar a irritación pélvica.",
    "No forzar articulación ni realizar con lesión.",
  ],
  [
    "Abdomen",
    "Irritación peritoneal (dolor a tos o percusión suave)",
    "Manos",
    "Supino",
    "Observa dolor con tos espontánea o percusión leve; valora defensa involuntaria con tacto suave.",
    "Dolor y defensa orientan a irritación peritoneal.",
    "Evita rebote repetido; avisar al supervisor si sospecha de abdomen agudo.",
  ],
  [
    "Abdomen",
    "Percusión hepática",
    "Manos",
    "Supino",
    "Identifica límites de matidez en línea medioclavicular derecha mediante percusión suave.",
    "Estima altura hepática; depende de técnica y hábito corporal.",
    "No sustituye imagen si indicada.",
  ],
  [
    "Abdomen",
    "Palpación esplénica dirigida",
    "Manos",
    "Supino o lateral derecho si tolera",
    "Inicia lejos del reborde costal izquierdo y avanza con respiración tranquila, sin presión intensa.",
    "Bazo palpable requiere contexto.",
    "Evitar si trauma o sospecha de lesión esplénica.",
  ],
  [
    "Abdomen",
    "Onda ascítica",
    "Manos y ayudante",
    "Supino",
    "Si hay distensión y es pertinente, bloquea transmisión cutánea en línea media con ayuda; percute un flanco y percibe onda opuesta.",
    "Onda puede orientar a ascitis importante.",
    "No sustituye ultrasonido.",
  ],
  [
    "Abdomen",
    "Exploración de hernias",
    "Luz, manos",
    "De pie y supino si tolera",
    "Inspecciona regiones umbilical e inguinal con permiso; observa protrusión con tos suave si seguro.",
    "Describe sitio, dolor y cambios con posición.",
    "No intentar reducción forzada; dolor intenso o irreductibilidad requiere evaluación.",
  ],
  [
    "Renal y urinario",
    "Puñopercusión lumbar (Giordano)",
    "Manos",
    "Sentado",
    "Coloca una mano sobre ángulo costovertebral y percute muy suavemente con la otra, comparando lados si indicado.",
    "Dolor puede sugerir afección renal o musculoesquelética.",
    "Evitar trauma o dolor intenso; no repetir.",
  ],
  [
    "Renal y urinario",
    "Palpación suprapúbica",
    "Manos",
    "Supino",
    "Inspecciona y palpa suavemente región suprapúbica; describe distensión o sensibilidad.",
    "Distensión puede orientar a globo vesical (vejiga distendida).",
    "No presionar intensamente; confirmar si indicado.",
  ],
  [
    "Neurológico",
    "Pares craneales: evaluación básica",
    "Luz, blanco visual",
    "Sentado",
    "Evalúa visión, pupilas, movimientos oculares, sensibilidad facial, simetría facial, audición, voz, elevación del paladar, hombros y lengua según indicación.",
    "Asimetría o déficit orienta a localización; requiere examen dirigido.",
    "No provocar reflejos invasivos sin indicación.",
    "neuro",
  ],
  [
    "Neurológico",
    "Pronator drift (deriva pronadora)",
    "Sin equipo",
    "Sentado o de pie protegido",
    "Pide extender brazos con palmas hacia arriba; si es seguro, cerrar ojos y observar descenso/pronación.",
    "Deriva asimétrica puede sugerir debilidad piramidal.",
    "No realizar de pie si riesgo de caída.",
    "neuro",
  ],
  [
    "Neurológico",
    "Dedo-nariz y talón-rodilla",
    "Sin equipo",
    "Sentado o supino",
    "Pide alternar dedo entre nariz y blanco; deslizar talón por tibia contraria; compara lados.",
    "Dismetría (error de distancia) orienta a alteración de coordinación.",
    "Adaptar a debilidad y dolor.",
    "neuro",
  ],
  [
    "Neurológico",
    "Movimientos alternantes rápidos",
    "Sin equipo",
    "Sentado",
    "Pide alternar pronación y supinación de manos sobre muslos; compara ritmo y precisión.",
    "Disdiadococinesia (dificultad de alternancia) puede indicar alteración cerebelosa.",
    "No exigir velocidad con dolor.",
    "neuro",
  ],
  [
    "Neurológico",
    "Sensibilidad superficial y vibratoria",
    "Algodón, diapasón 128 Hz",
    "Sentado o supino",
    "Explica estímulo; compara tacto ligero bilateral y vibración sobre prominencias óseas si indicado.",
    "Describe distribución y simetría.",
    "No usar estímulos lesivos.",
    "neuro",
  ],
  [
    "Neurológico",
    "Reflejo plantar (Babinski)",
    "Objeto romo",
    "Supino",
    "Desliza estímulo romo por borde lateral de planta hacia antepié; observa respuesta.",
    "Extensión del hallux (dedo gordo) puede sugerir lesión corticoespinal en adulto; interpretar según edad.",
    "No usar objetos punzantes ni repetir si dolor.",
    "neuro",
  ],
  [
    "Neurológico",
    "Reflejos bicipital, tricipital, rotuliano y aquíleo",
    "Martillo",
    "Músculos relajados",
    "Identifica tendón, aplica golpe breve y compara ambos lados; documenta escala utilizada.",
    "Asimetría o reflejos alterados requieren correlación con fuerza y tono.",
    "Evitar lesiones y dolor.",
    "neuro",
  ],
  [
    "Neurológico",
    "Marcha habitual y en tándem",
    "Espacio libre",
    "De pie con apoyo disponible",
    "Observa inicio, base, pasos y giro; si seguro, pide caminar talón-punta.",
    "Describe inestabilidad, asimetría y patrón.",
    "No exponer a caída.",
    "neuro",
  ],
  [
    "Neurológico",
    "Rigidez nucal y signos meníngeos",
    "Sin equipo",
    "Supino",
    "Solo si indicado y no hay riesgo cervical, valora flexión pasiva suave del cuello; consulta Kernig/Brudzinski con supervisor.",
    "Rigidez puede orientar a irritación meníngea; ausencia no excluye meningitis.",
    "No movilizar cuello con trauma o sospecha de lesión; no retrasar atención.",
    "neuro",
  ],
  [
    "Estado mental y cognición",
    "Orientación y atención",
    "Conversación",
    "Ambiente tranquilo",
    "Pregunta fecha aproximada, lugar y situación; solicita tarea breve de atención adaptada a idioma/escolaridad.",
    "Describe respuesta, no diagnostica demencia por sí sola.",
    "Considerar audición, lenguaje y delirium.",
    "neuro",
  ],
  [
    "Estado mental y cognición",
    "Examen del estado mental",
    "Conversación",
    "Privacidad",
    "Observa conducta, discurso, ánimo referido, afecto observado, curso de pensamiento y percepción; pregunta seguridad directamente si procede.",
    "Describe hallazgos y diferencia relato de observación.",
    "Riesgo de autolesión o daño requiere supervisión inmediata.",
    "neuro",
  ],
  [
    "Extremidades y músculo esquelético",
    "Movilidad activa y pasiva",
    "Sin equipo",
    "Según articulación",
    "Pide movimiento activo primero; evalúa pasivo suavemente si indicado, compara lados y registra limitación.",
    "Diferencia limitación por dolor, rigidez o debilidad.",
    "No forzar trauma ni dolor intenso.",
  ],
  [
    "Extremidades y músculo esquelético",
    "Phalen (túnel carpiano)",
    "Sin equipo",
    "Sentado",
    "Pide flexión de muñecas manteniendo dorsos de manos juntos hasta 60 s si tolera.",
    "Parestesias en distribución mediana orientan a túnel carpiano.",
    "Detener al reproducir síntomas; no confirma por sí sola.",
  ],
  [
    "Extremidades y músculo esquelético",
    "Tinel en muñeca",
    "Manos",
    "Sentado",
    "Percute suavemente sobre nervio mediano en muñeca.",
    "Hormigueo irradiado en distribución mediana orienta a irritación nerviosa.",
    "No percutir zonas lesionadas.",
  ],
  [
    "Extremidades y músculo esquelético",
    "Arco doloroso del hombro",
    "Sin equipo",
    "Sentado o de pie",
    "Pide abducción activa progresiva; registra arco de dolor y limitación.",
    "Dolor durante arco puede orientar a patología subacromial.",
    "Evita movimientos si trauma reciente.",
  ],
  [
    "Extremidades y músculo esquelético",
    "Derrame de rodilla: onda y peloteo",
    "Manos",
    "Supino, rodilla relajada",
    "Inspecciona; desplaza líquido suavemente hacia región suprapatelar y valora onda o movilidad patelar según técnica.",
    "Hallazgo compatible con derrame articular.",
    "No realizar presión intensa ni en lesión aguda sin valoración.",
  ],
  [
    "Extremidades y músculo esquelético",
    "Lachman",
    "Manos",
    "Supino, rodilla 20–30°",
    "Con supervisión estabiliza fémur y desplaza tibia suavemente hacia delante; compara tope y traslación.",
    "Laxitud puede orientar a lesión de ligamento cruzado anterior.",
    "No realizar en trauma no evaluado, dolor intenso o sospecha de fractura.",
  ],
  [
    "Extremidades y músculo esquelético",
    "FABER (Patrick)",
    "Sin equipo",
    "Supino",
    "Con supervisión coloca tobillo sobre rodilla contraria, estabiliza pelvis y permite descenso suave de rodilla.",
    "Dolor inguinal o posterior puede orientar a cadera o región sacroilíaca.",
    "No forzar amplitud ni realizar con lesión aguda.",
  ],
  [
    "Columna vertebral",
    "Inspección y movilidad vertebral",
    "Sin equipo",
    "De pie si seguro",
    "Observa alineación, curvaturas y marcha; pide flexión y extensión suaves si indicado.",
    "Describe desviación, rigidez o dolor.",
    "No movilizar ante trauma o déficit agudo sin evaluación.",
  ],
  [
    "Columna vertebral",
    "Lasègue (elevación pierna recta)",
    "Sin equipo",
    "Supino",
    "Eleva lentamente pierna con rodilla extendida; registra ángulo y localización de dolor.",
    "Dolor irradiado típico puede orientar a irritación radicular lumbosacra.",
    "Detener si dolor intenso; no forzar ni usar en trauma.",
  ],
  [
    "Mamas",
    "Inspección y palpación mamaria dirigida",
    "Luz, manos",
    "Sentada y supina según indicación",
    "Con consentimiento específico y acompañante según protocolo, inspecciona simetría y piel; personal capacitado palpa sistemáticamente y documenta hallazgos.",
    "Describe localización de masa, tamaño, movilidad, dolor y cambios cutáneos.",
    "No realizar sin consentimiento, supervisión o indicación.",
  ],
  [
    "Genitales",
    "Inspección genital externa",
    "Luz, guantes",
    "Según indicación y privacidad",
    "Explica finalidad, solicita consentimiento y acompañante; con supervisor, observa solo área necesaria y documenta lesiones o secreciones.",
    "Describe hallazgos objetivos y límites del examen.",
    "No realizar examen interno sin capacitación e indicación.",
  ],
  [
    "Rectal",
    "Inspección perianal",
    "Luz, guantes",
    "Lateral si tolera",
    "Con consentimiento y supervisión, inspecciona región perianal según indicación.",
    "Describe fisuras, lesiones o sangrado visibles.",
    "No realizar sin consentimiento; diferir ante contraindicación.",
  ],
  [
    "Obstétrica",
    "Valoración abdominal obstétrica dirigida",
    "Cinta métrica, material institucional",
    "Según edad gestacional y tolerancia",
    "Personal capacitado valora altura uterina y presentación fetal según protocolo; registrar edad gestacional y método.",
    "Interpretar según semanas, técnica y contexto.",
    "No realizar maniobras sin capacitación; síntomas de alarma requieren atención inmediata.",
  ],
  [
    "Pediátrica / neonatal",
    "Inspección y antropometría pediátrica",
    "Báscula, infantómetro/tallímetro, cinta",
    "Con cuidador y técnica según edad",
    "Mide peso, longitud o talla y perímetro cefálico cuando corresponda; registra edad exacta y método.",
    "Interpretar con curvas apropiadas a edad y sexo; no usar IMC adulto en lactantes.",
    "Evitar caídas y enfriamiento.",
  ],
  [
    "Pediátrica / neonatal",
    "Fontanelas y suturas",
    "Manos, luz",
    "Lactante tranquilo y sostenido",
    "Observa y palpa suavemente fontanelas y suturas; registra posición, tensión y tamaño si indicado.",
    "Hallazgos dependen de edad, hidratación y posición; abombamiento persistente requiere valoración.",
    "No presionar fuerte ni interpretar durante llanto aislado.",
  ],
];
for (const a of M) addM(...a);
addM(
  "Neurológico",
  "Kernig",
  "Sin equipo",
  "Supino",
  "Con cadera y rodilla flexionadas a 90 grados, extiende suavemente rodilla si está indicado.",
  "Dolor o resistencia marcada puede orientar a irritación meníngea; baja sensibilidad.",
  "No forzar; evitar lesión, dolor intenso o sospecha de trauma.",
  "neuro",
);
addM(
  "Neurológico",
  "Brudzinski",
  "Sin equipo",
  "Supino",
  "Con autorización del supervisor, flexiona cuello suavemente solo si es seguro; observa flexión involuntaria de caderas y rodillas.",
  "Respuesta puede sugerir irritación meníngea; ausencia no descarta meningitis.",
  "No realizar ante trauma o riesgo cervical; no retrasar atención.",
  "neuro",
);
addM(
  "Ojos",
  "Reflejo pupilar alternante",
  "Linterna",
  "Sentado, mirada lejana",
  "Alterna luz entre ambos ojos a intervalos similares y observa respuesta pupilar.",
  "Dilatación relativa al iluminar un ojo puede orientar a defecto pupilar aferente relativo.",
  "Evita exposición prolongada; requiere entrenamiento.",
  "neuro",
);
addM(
  "Extremidades y músculo esquelético",
  "Signo de Chvostek",
  "Manos",
  "Sentado",
  "Percute suavemente sobre trayecto del nervio facial anterior al oído.",
  "Contracción facial puede asociarse a hiperexcitabilidad neuromuscular, incluso sin hipocalcemia.",
  "No diagnostica hipocalcemia; confirmar con evaluación clínica y laboratorio.",
);
addM(
  "Cuello y tiroides",
  "Palpación posterior de tiroides",
  "Manos",
  "Explorador detrás, paciente sentado",
  "Identifica istmo y palpa cada lóbulo desde atrás mientras el paciente deglute si es seguro.",
  "Registra tamaño, superficie, consistencia y movilidad.",
  "No comprimir ni forzar deglución.",
);
addM(
  "Extremidades y músculo esquelético",
  "Prueba de Jobe (supraespinoso)",
  "Sin equipo",
  "Sentado o de pie",
  "Con supervisión, eleva brazos en plano escapular y aplica resistencia suave según tolerancia.",
  "Dolor o debilidad puede orientar a lesión de manguito rotador.",
  "No realizar ante trauma no evaluado o dolor intenso.",
);
addM(
  "Extremidades y músculo esquelético",
  "Cajón anterior de rodilla",
  "Manos",
  "Supino, rodilla flexionada",
  "Estabiliza pie y desplaza tibia hacia delante suavemente con supervisión.",
  "Traslación aumentada puede orientar a lesión del ligamento cruzado anterior.",
  "No realizar en trauma no evaluado o sospecha de fractura.",
);
addM(
  "Pediátrica / neonatal",
  "Reflejo rojo neonatal",
  "Oftalmoscopio",
  "Lactante sostenido, luz reducida",
  "Personal capacitado compara reflejos pupilares rojos con oftalmoscopio.",
  "Asimetría, ausencia o leucocoria requiere valoración especializada.",
  "No sustituye exploración oftalmológica; evitar luz prolongada.",
);

// Guided fields and structured panels.
const originalInput = input;
input = function (k, l, t = "text", opts = "", value = c()?.f[k] || "", handler = "setf") {
  let html = originalInput(k, l, t, opts, value, handler);
  return guides[k] && handler === "setf" ? html.replace("</label>", '</label><p class="question">' + esc(guides[k]) + "</p>") : html;
};
function groupPanels(s) {
  let groups = groups2[s] || [["Registro", fields[s].map((a) => a[0])]];
  return groups
    .map(([title, keys]) =>
      panel(
        esc(title),
        `<div class="grid">${keys
          .map((k) => fields[s].find((a) => a[0] === k))
          .filter(Boolean)
          .map((a) => input(...a))
          .join("")}</div>`,
      ),
    )
    .join("");
}
function addSymptom() {
  let name = $("symName").value.trim();
  if (!name) return toast("Escribe el síntoma.");
  let k = "sym_" + id();
  c().f[k] = name;
  for (let [a] of alicia) c().f[k + "_" + a] = "";
  persist();
  renderMain();
}
function symptomPanels() {
  let f = c().f;
  let keys = Object.keys(f).filter((k) => /^sym_[a-zA-Z0-9-]+$/.test(k) && !alicia.some(([a]) => k.endsWith("_" + a)));
  return panel(
    "ALICIA por síntoma adicional",
    `<div class="row"><input id="symName" placeholder="Ej. dolor abdominal"><button onclick="addSymptom()">Añadir síntoma</button></div>` +
      keys
        .map(
          (k) =>
            `<details open><summary>${esc(f[k])}</summary><div class="grid">${alicia.map(([a, l, q]) => `<div class="wide"><label>${esc(l)}</label><p class="question">${esc(q)}</p><textarea oninput="setf('${esc(k + "_" + a)}',this.value)">${esc(f[k + "_" + a] || "")}</textarea></div>`).join("")}</div><button onclick="removeSymptom('${esc(k)}')">Eliminar ficha</button></details>`,
        )
        .join("") +
      '<p class="note">En síntomas no dolorosos, adaptar las preguntas; registrar solo lo pertinente. PEPA organiza el relato cronológico; ALICIA caracteriza cada dolor. La expansión de ALICIA puede variar entre escuelas.</p>',
  );
}
function removeSymptom(k) {
  if (!confirm("¿Eliminar ficha?")) return;
  delete c().f[k];
  for (const [a] of alicia) delete c().f[k + "_" + a];
  persist();
  renderMain();
}
const prevReview = reviewText;
reviewText = function () {
  let out = prevReview(),
    f = c().f,
    keys = Object.keys(f).filter((k) => /^sym_[a-zA-Z0-9-]+$/.test(k) && !alicia.some(([a]) => k.endsWith("_" + a)));
  if (keys.length)
    out.push([
      "ALICIA por síntoma",
      keys.map((k) => f[k] + "\n" + alicia.map(([a, l]) => l + ": " + (f[k + "_" + a] || "No registrado")).join("\n")).join("\n\n"),
    ]);
  return out;
};
function calcPanel(title, desc, inputs, kind, extra = "", guide = "") {
  return panel(
    title,
    `<p class="note">${esc(desc)}</p><div class="grid">${inputs.map(([k, l]) => `<div><label>${esc(l)}</label><input type="number" step="any" id="${k}"></div>`).join("")}</div>${extra}<button onclick="calcExtra('${kind}')">Calcular</button><p id="${kind}" role="status"></p>${guide}`,
  );
}
function calcExtra(k) {
  let num = (id) => ($(id).value.trim() === "" ? NaN : Number($(id).value)),
    p = (id) => Number.isFinite(num(id)) && num(id) > 0;
  let out = "Datos incompletos o inválidos.";
  if (k === "bmi2" && p("bw") && p("bh")) {
    let n = num("bw") / (num("bh") / 100) ** 2;
    out = n.toFixed(2) + " kg/m² · " + ($("bmiAdult").checked ? bmiClass(n) : "Sin clasificación: confirma población adulta aplicable.");
  }
  if (k === "map2" && p("sb") && p("db") && num("sb") >= num("db")) {
    let n = (num("sb") + 2 * num("db")) / 3;
    out =
      n.toFixed(1) +
      " mmHg · " +
      (n < 65 ? "Por debajo de 65 mmHg" : "Alcanza o supera 65 mmHg") +
      " (referencia inicial para adultos con choque séptico; no define normalidad ni hipertensión).";
  }
  if (k === "bsa2" && p("sw") && p("sh"))
    out =
      Math.sqrt((num("sw") * num("sh")) / 3600).toFixed(3) +
      " m² · Sin clasificación universal; interpretar según edad, talla y finalidad clínica.";
  if (k === "wh2" && p("wc") && p("hip")) {
    let n = num("wc") / num("hip"),
      sex = $("whSex").value;
    out =
      n.toFixed(3) +
      " · " +
      (!$("whAdult").checked || !sex
        ? "Sin categoría: confirmar adulto no gestante y seleccionar referencia"
        : n >= (sex === "M" ? 0.9 : 0.85)
          ? "Supera o alcanza el umbral de riesgo metabólico aumentado"
          : "Por debajo del umbral de referencia; no descarta riesgo metabólico");
  }
  if (k === "diur2" && Number.isFinite(num("ur")) && num("ur") >= 0 && p("uw") && p("ut")) {
    let n = num("ur") / (num("uw") * num("ut"));
    out =
      n.toFixed(3) +
      " mL/kg/h · " +
      ($("urAdult").checked ? urineClass(n, num("ut")) : "Sin estadificación: confirma contexto adulto y medición continua fiable.") +
      "; valorar creatinina, obstrucción y otros datos clínicos.";
  }
  if (k === "gcs2") {
    let a = ["ge", "gv", "gm"].map((id) => Number($(id).value));
    if (a.every((x) => x > 0)) {
      let n = a.reduce((x, y) => x + y, 0);
      out = `${n}/15 (E${a[0]} V${a[1]} M${a[2]}) · ${gcsClass(n)} si corresponde a traumatismo craneoencefálico; valorar confusores y evolución.`;
    } else out = "No totalizar si un componente no es valorable.";
  }
  $(k).textContent = out;
}
function extraCalcs() {
  return (
    calcPanel(
      "IMC independiente",
      "Peso (kg) / talla (m)². No interpreta percentiles ni embarazo.",
      [
        ["bw", "Peso kg"],
        ["bh", "Talla cm"],
      ],
      "bmi2",
      calcContext("bmiAdult", "Confirmo edad ≥20 años, sin embarazo ni edema importante"),
      bmiRanges(),
    ) +
    calcPanel(
      "Presión arterial media (PAM)",
      "(PAS + 2 × PAD)/3; aproximación, no sustituye monitorización.",
      [
        ["sb", "Sistólica mmHg"],
        ["db", "Diastólica mmHg"],
      ],
      "map2",
      "",
      ranges(
        [
          ["<65 mmHg", "Por debajo de la meta inicial en choque séptico adulto"],
          ["≥65 mmHg", "Alcanza o supera esa meta; no es categoría de PA normal"],
        ],
        calcRefs.pam,
        "Surviving Sepsis Campaign 2026",
      ),
    ) +
    calcPanel(
      "Superficie corporal (Mosteller)",
      "Raíz cuadrada de talla en cm × peso en kg / 3600.",
      [
        ["sw", "Peso kg"],
        ["sh", "Talla cm"],
      ],
      "bsa2",
      "",
      '<p class="note">No hay una escala universal de normalidad para superficie corporal.</p>',
    ) +
    calcPanel(
      "Índice cintura/cadera",
      "Perímetro cintura / perímetro cadera, ambos en cm.",
      [
        ["wc", "Cintura cm"],
        ["hip", "Cadera cm"],
      ],
      "wh2",
      `<label>Sexo de referencia</label><select id="whSex"><option value="">Selecciona</option><option value="F">Femenino</option><option value="M">Masculino</option></select>${calcContext("whAdult", "Confirmo adulto no gestante")}`,
      ranges(
        [
          ["Mujer <0.85 / hombre <0.90", "Por debajo del umbral"],
          ["Mujer ≥0.85 / hombre ≥0.90", "Riesgo metabólico aumentado"],
        ],
        calcRefs.wh,
        "OPS · referencia antropométrica",
      ),
    ) +
    calcPanel(
      "Gasto urinario",
      "Volumen en mL / (peso kg × horas); no aplica como diagnóstico aislado.",
      [
        ["ur", "Orina mL"],
        ["uw", "Peso kg"],
        ["ut", "Horas"],
      ],
      "diur2",
      calcContext("urAdult", "Confirmo adulto y volumen urinario fiable durante todo el intervalo"),
      ranges(
        [
          ["<0.5 durante 6 a <12 h", "Estadio 1 por diuresis"],
          ["<0.5 durante ≥12 h", "Estadio 2 por diuresis"],
          ["<0.3 durante ≥24 h o anuria ≥12 h", "Estadio 3 por diuresis"],
        ],
        calcRefs.ur,
        "Manual Merck · criterios KDIGO 2012",
      ),
    ) +
    panel(
      "Escala de coma de Glasgow (adulto)",
      `<p class="note">Registra la mejor respuesta observada. No provocar estímulos dolorosos sin capacitación. No totalizar si algún componente no es valorable.</p><div class="grid">${[
        ["ge", "Ocular", ["4|Espontánea", "3|A voz", "2|A presión", "1|Ninguna"]],
        ["gv", "Verbal", ["5|Orientada", "4|Confusa", "3|Palabras", "2|Sonidos", "1|Ninguna"]],
        ["gm", "Motora", ["6|Obedece", "5|Localiza", "4|Flexión normal / retirada", "3|Flexión anormal", "2|Extensión", "1|Ninguna"]],
      ]
        .map(
          ([k, l, o]) =>
            `<div><label>${l}</label><select id="${k}"><option value="0">Sin valorar / no valorable</option>${o
              .map((s) => {
                let [v, t] = s.split("|");
                return `<option value="${v}">${v} · ${t}</option>`;
              })
              .join("")}</select></div>`,
        )
        .join(
          "",
        )}</div><button onclick="calcExtra('gcs2')">Calcular</button><p id="gcs2"></p>${link("https://www.msdmanuals.com/professional/multimedia/table/glasgow-coma-scale", "Manual MSD · escala de Glasgow")}${ranges(
        [
          ["13–15", "TCE leve"],
          ["9–12", "TCE moderado"],
          ["3–8", "TCE grave"],
        ],
        calcRefs.gcs,
        "Manual MSD · gravedad del traumatismo craneoencefálico",
      )}`,
    )
  );
}
