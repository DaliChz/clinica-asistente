// Tablet edition · real patient identification (stays on the tablet).
// Identifiers listed in ID_KEYS are removed before any AI request (see 22-ai-openai.js).
"use strict";

const idFields = [
  ["ap_pat", "Apellido paterno", "text"],
  ["ap_mat", "Apellido materno", "text"],
  ["nombre", "Nombre(s)", "text"],
  ["fnac", "Fecha de nacimiento", "date"],
  ["lnac", "Lugar de nacimiento", "text"],
  ["domicilio", "Domicilio", "text"],
  ["telefono", "Teléfono / contacto", "text"],
  ["cama", "Cama / número de expediente", "text"],
];
fields.ficha.unshift(...idFields);
// Fields of page 1 of the printed form that v10 kept combined in one box.
fields.ficha.push(
  ["hora_fin", "Hora de fin", "time"],
  ["residencia", "Lugar de residencia", "text"],
  ["religion", "Religión", "text"],
  ["escolaridad", "Escolaridad", "text"],
  ["discapacidad", "Discapacidad", "select", "No|Sí"],
  ["discap_det", "Discapacidad: especifique", "text"],
  ["espanol", "Habla español", "select", "Sí|No"],
  ["lengua", "Lengua indígena (especifique)", "text"],
  ["otroidioma", "Otro idioma (especifique)", "text"],
);
// Keys never sent to the AI. Includes the ones v10 already excluded.
const ID_KEYS = new Set([...idFields.map((a) => a[0]), "alias", "fecha", "hora", "hora_fin", "servicio", "informante", "autor", "contexto", "residencia"]);
const NAME_KEYS = ["nombre", "ap_pat", "ap_mat"];

changeLabel("ficha", "alias", "Código interno (opcional)");
changeLabel("ficha", "servicio", "Servicio / contexto");
changeLabel("ficha", "contexto", "Cultura, creencias y contexto relevantes");
changeLabel("ficha", "hora", "Hora de inicio");
changeLabel("ficha", "ocupacion", "Ocupación");
changeLabel("ficha", "civil", "Estado civil / convivencia");
changeLabel("ficha", "idioma", "Comunicación: idioma preferido y apoyos");
Object.assign(guides, {
  alias: "Opcional: un código corto para identificar el caso en listas (por ejemplo, la cama).",
  nombre: "Confirma la escritura con el paciente o con su identificación.",
  ap_pat: "Confirma la escritura con el paciente o con su identificación.",
  fnac: "¿Cuál es su fecha de nacimiento? La edad se calcula automáticamente.",
  lnac: "¿Dónde nació?",
  domicilio: "Registra solo si es necesario para la atención o el seguimiento.",
  telefono: "Contacto del paciente o de un familiar responsable.",
});

// Identification groups, following page 1 of the original form.
(() => {
  const plan = [
    ["Datos de la historia clínica", ["fecha", "hora", "hora_fin", "servicio", "autor", "interrog", "informante"]],
    ["Ficha de identificación", ["ap_pat", "ap_mat", "nombre", "fnac", "edad", "sexo", "etapa", "religion", "lnac", "residencia", "domicilio", "telefono", "cama", "alias"]],
    ["Datos sociodemográficos", ["ocupacion", "escolaridad", "civil", "discapacidad", "discap_det", "espanol", "lengua", "otroidioma", "idioma", "contexto"]],
  ];
  const used = new Set(plan.flatMap((g) => g[1]));
  const rest = fields.ficha.map((a) => a[0]).filter((k) => !used.has(k));
  plan[2][1].push(...rest); // never hide a field that exists
  groups2.ficha = plan;
})();

function fullName(f) {
  return NAME_KEYS.map((k) => String(f?.[k] || "").trim())
    .filter(Boolean)
    .join(" ");
}
function patientLabel(p) {
  let v = p.visits.find((v) => v.id === p.active) || p.visits[p.visits.length - 1];
  return fullName(v?.f) || v?.f.alias || p.code || "Sin nombre";
}
function ageFrom(dateStr) {
  let d = new Date(dateStr + "T00:00");
  if (isNaN(d) || d > new Date()) return "";
  let now = new Date(),
    months = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth() - (now.getDate() < d.getDate() ? 1 : 0);
  return months < 24 ? (months / 12).toFixed(2) : String(Math.floor(months / 12));
}

const prevSetfId = setf;
setf = function (k, v) {
  prevSetfId(k, v);
  if (k === "fnac" && v) {
    let age = ageFrom(v);
    if (age !== "") {
      c().f.edad = age;
      if ($("f_edad")) $("f_edad").value = age;
    }
  }
  if (NAME_KEYS.includes(k) || k === "alias") patient().code = fullName(c().f) || c().f.alias || "Sin nombre";
};

// Identification is relatively permanent: carry it to each new visit.
const prevVisitId = newVisit;
newVisit = function (p) {
  prevVisitId(p);
  let a = patient().visits,
    prev = a[a.length - 2],
    now = a[a.length - 1];
  if (!prev) return;
  for (let k of [...idFields.map((x) => x[0]), "contexto", "ocupacion", "civil", "idioma", "residencia", "religion", "escolaridad", "discapacidad", "discap_det", "espanol", "lengua", "otroidioma"]) if (prev.f[k] && !now.f[k]) now.f[k] = prev.f[k];
  if (now.f.fnac) now.f.edad = ageFrom(now.f.fnac) || now.f.edad;
  persist();
  renderMain();
};

// Patient list: search, newest activity first, names visible.
let expQuery = "";
function expItems() {
  let q = norm(expQuery).trim();
  let list = [...db.patients].sort((a, b) => (b.updated || 0) - (a.updated || 0));
  if (q)
    list = list.filter((p) =>
      norm([patientLabel(p), p.code, ...p.visits.flatMap((v) => [v.f.cama, v.f.alias, v.f.mot, v.f.dx])].join(" ")).includes(q),
    );
  if (!list.length) return `<p class="muted">${db.patients.length ? "Sin coincidencias." : "Aún no hay expedientes."}</p>`;
  return list
    .map((p) => {
      let last = p.visits[p.visits.length - 1],
        f = last?.f || {},
        meta = [f.edad ? f.edad + " años" : "", f.sexo && f.sexo !== "No especificado" ? f.sexo : "", f.cama ? "Cama/exp. " + f.cama : ""]
          .filter(Boolean)
          .join(" · ");
      return `<section class="panel patient-card"><div class="row"><div class="grow"><h2>${esc(patientLabel(p))}</h2><small>${esc(meta || "Sin datos de identificación")}</small></div><button class="primary" onclick="activate('${p.id}','${last.id}')">Abrir</button><button onclick="newVisit('${p.id}')">+ Consulta</button><button class="danger" onclick="removePatient('${p.id}')">Eliminar</button></div><details><summary>${p.visits.length} consulta${p.visits.length === 1 ? "" : "s"} · última: ${esc(f.fecha || "sin fecha")} · ${esc(f.mot || "sin motivo")}</summary>${p.visits
        .map(
          (v, i) =>
            `<div class="row" style="margin-top:7px"><button class="mini" onclick="activate('${p.id}','${v.id}')">Consulta ${i + 1}</button><small>${esc(v.f.fecha || "Sin fecha")} · ${esc(v.f.mot || "Sin motivo")}</small></div>`,
        )
        .join("")}</details></section>`;
    })
    .join("");
}
function expPanel() {
  return (
    heading("Expedientes", "Se guardan automáticamente en esta tablet. Crea respaldos con regularidad.") +
    backupReminder() +
    `<div class="row" style="margin:14px 0"><button class="primary" onclick="newPatient()">+ Nuevo expediente</button><button onclick="newPatient(true)">Probar caso ficticio</button><input class="grow" type="search" placeholder="Buscar por nombre, cama, motivo o diagnóstico" value="${esc(expQuery)}" oninput="expQuery=this.value;$('expList').innerHTML=expItems()"></div><div id="expList">${expItems()}</div>` +
    panel(
      "Recuperar respaldo",
      `<input type="file" id="restore" accept=".clinica,.json,.txt"><button onclick="restoreFile()">Importar</button><p class="note">Reemplaza todos los expedientes de la tablet por los del respaldo. Requiere la contraseña con la que se creó.</p>`,
    )
  );
}
