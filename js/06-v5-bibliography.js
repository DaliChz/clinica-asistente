// v5: manual bibliography per visit.
// Classic script: shares globals with the other js/ files; load order matters (see index.html).
"use strict";
// v5: manually managed references, scoped to each visit. Old backups use an empty list.
function bibList(x = c()) {
  return Array.isArray(x?.bibliography) ? x.bibliography : [];
}
function bibReference(b) {
  let t = String(b.reference || "").trim(),
    u = String(b.url || "").trim();
  return t + (u && !t.includes(u) ? " " + u : "");
}
function bibliographyText(x = c()) {
  return bibList(x).map(bibReference).filter(Boolean).join("\n\n");
}
function bibSafeUrl(s) {
  try {
    let u = new URL(s);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}
function bibliographyPanel(x) {
  let list = bibList(x);
  return (
    heading("Bibliografía", "Referencias manuales de esta consulta. No se mezclan con las fuentes generales del programa.") +
    panel(
      "Añadir referencia",
      `<p>Escribe o pega una referencia por registro, en APA 7, Vancouver u otro estilo. Se conserva tu redacción; no se completan ni verifican automáticamente los datos bibliográficos.</p><label for="bibRef">Referencia completa</label><textarea id="bibRef" placeholder="Autor o institución. (Año). Título. Editorial o revista. DOI/URL."></textarea><div class="grid"><div><label for="bibUrl">URL o DOI como enlace (opcional)</label><input id="bibUrl" type="url" placeholder="https://..."></div><div><label for="bibTopic">Apartado relacionado (opcional)</label><select id="bibTopic">${opt(["Sin especificar", "Historia clínica y semiología", "Antecedentes", "Interrogatorio", "Exploración física", "Farmacología", "Laboratorio y gabinete", "Diagnóstico diferencial", "Plan y tratamiento", "Calculadoras", "Otros"], "Sin especificar")}</select></div></div><p class="note">Usa solo referencias bibliográficas, sin datos identificables de pacientes. El apartado es una etiqueta organizativa, no se añade a la cita exportada.</p><button class="primary" onclick="bibAdd()">+ Agregar referencia</button>`,
    ) +
    panel(
      "Referencias registradas (" + list.length + ")",
      list.length
        ? `<div class="row"><button onclick="copyText(bibliographyText())">Copiar bibliografía</button><button onclick="bibSort()">Ordenar alfabéticamente</button><button onclick="go('export')">Ir a exportación</button></div>` +
            list
              .map(
                (b, i) =>
                  `<section style="border-top:1px solid var(--line);margin-top:14px;padding-top:12px"><div class="row"><strong>Referencia ${i + 1}</strong><span class="grow"></span>${b.topic && b.topic !== "Sin especificar" ? `<span class="tag">${esc(b.topic)}</span>` : ""}</div><pre style="margin:8px 0">${esc(bibReference(b))}</pre>${bibSafeUrl(b.url) ? `<p><a href="${esc(bibSafeUrl(b.url))}" target="_blank" rel="noopener noreferrer">Consultar fuente</a></p>` : ""}<details><summary>Editar referencia</summary><label for="bibEditRef${i}">Referencia</label><textarea id="bibEditRef${i}">${esc(b.reference || "")}</textarea><label for="bibEditUrl${i}">URL opcional</label><input id="bibEditUrl${i}" type="url" value="${esc(b.url || "")}"><label for="bibEditTopic${i}">Apartado relacionado</label><select id="bibEditTopic${i}">${opt(["Sin especificar", "Historia clínica y semiología", "Antecedentes", "Interrogatorio", "Exploración física", "Farmacología", "Laboratorio y gabinete", "Diagnóstico diferencial", "Plan y tratamiento", "Calculadoras", "Otros"], b.topic || "Sin especificar")}</select><button class="primary" onclick="bibEdit(${i})">Guardar cambios</button></details><div class="row" style="margin-top:8px"><button class="mini" onclick="bibMove(${i},-1)" ${i === 0 ? "disabled" : ""}>Subir</button><button class="mini" onclick="bibMove(${i},1)" ${i === list.length - 1 ? "disabled" : ""}>Bajar</button><button class="mini danger" onclick="bibRemove(${i})">Eliminar</button></div></section>`,
              )
              .join("")
        : '<p class="muted">Aún no has añadido referencias.</p>',
    ) +
    panel(
      "Exportación y conservación",
      '<p>Las referencias se incorporan al final de la historia clínica en Word y en ambos formatos de PDF. También se conservan en el respaldo cifrado y pueden restaurarse. No se envían automáticamente a la IA.</p><p class="note">Los registros permanecen en memoria hasta que generes el respaldo cifrado. Guarda un respaldo antes de cerrar el programa.</p>',
    )
  );
}
function bibRead(refId, urlId, topicId) {
  let reference = $(refId).value.trim(),
    url = $(urlId).value.trim(),
    topic = $(topicId).value;
  if (!reference) {
    toast("Escribe la referencia completa.");
    return null;
  }
  if (url && !bibSafeUrl(url)) {
    toast("Introduce una URL válida con https:// o http://.");
    return null;
  }
  return { reference, url, topic };
}
function bibAdd() {
  let b = bibRead("bibRef", "bibUrl", "bibTopic");
  if (!b) return;
  let x = c();
  x.bibliography = bibList(x);
  x.bibliography.push(b);
  persist();
  renderMain();
  toast("Referencia agregada.");
}
function bibEdit(i) {
  let b = bibRead("bibEditRef" + i, "bibEditUrl" + i, "bibEditTopic" + i);
  if (!b || !bibList()[i]) return;
  c().bibliography[i] = b;
  persist();
  renderMain();
  toast("Referencia actualizada.");
}
function bibRemove(i) {
  if (!bibList()[i] || !confirm("¿Eliminar esta referencia de la consulta?")) return;
  c().bibliography.splice(i, 1);
  persist();
  renderMain();
  toast("Referencia eliminada.");
}
function bibMove(i, d) {
  let a = bibList(),
    j = i + d;
  if (!a[i] || j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]];
  persist();
  renderMain();
}
function bibSort() {
  let a = bibList();
  a.sort((a, b) => bibReference(a).localeCompare(bibReference(b), "es", { sensitivity: "base" }));
  persist();
  renderMain();
}
