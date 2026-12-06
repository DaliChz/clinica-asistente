// v6: personal library of files and links.
// Classic script: shares globals with the other js/ files; load order matters (see index.html).
"use strict";
// v6: Personal academic library, independent of the clinical case. Explicit per-visit links.
const materialTopics = [
  "General",
  "Propedéutica y semiología",
  "Anatomía y fisiología",
  "Antecedentes",
  "Interrogatorio",
  "Exploración física",
  "Farmacología",
  "Laboratorio y gabinete",
  "Diagnóstico diferencial",
  "Tratamiento y guías clínicas",
  "Pediatría",
  "Gineco-obstetricia",
  "Geriatría",
  "Calculadoras",
  "Otros",
];
const materialTypes = [
  "Guía clínica",
  "Libro / capítulo",
  "Artículo",
  "Presentación / apuntes",
  "Protocolo / normativa",
  "Video",
  "Sitio web",
  "Otro",
];
const materialMime = {
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/plain",
  csv: "text/plain",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  doc: "application/msword",
  ppt: "application/vnd.ms-powerpoint",
  xls: "application/vnd.ms-excel",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};
const materialLimit = 10 * 1024 * 1024,
  materialTotal = 30 * 1024 * 1024;
let materialQuery = "",
  materialFilter = "",
  materialEditing = "",
  materialBusy = false;
function materialList() {
  return Array.isArray(db.materials) ? db.materials : [];
}
function selectedMaterials(x = c()) {
  let a = Array.isArray(x?.materialIds) ? x.materialIds : [];
  return materialList().filter((m) => a.includes(m.id));
}
function materialAI() {
  let remaining = 12000;
  return selectedMaterials().map((m) => {
    let text = String(m.excerpt || ""),
      take = text.slice(0, Math.min(8000, remaining));
    remaining -= take.length;
    return {
      titulo: m.title,
      tema: m.topic,
      referencia: m.citation || "",
      enlace: m.url || "",
      archivo: m.file?.name || "",
      pagina_o_seccion: m.locator || "",
      extracto: take,
      nota:
        take.length < text.length
          ? "Extracto truncado por límite; no representa la obra completa."
          : take
            ? "Extracto aportado por el usuario; no verificado."
            : "Solo metadatos; contenido no leído.",
    };
  });
}
function materialSize(n) {
  return n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`;
}
function materialBytes() {
  return materialList().reduce((n, m) => n + (m.file?.size || 0), 0);
}
function materialPanel() {
  let m = materialList().find((a) => a.id === materialEditing) || {},
    f = m.file;
  return (
    heading("Material de consulta", "Biblioteca personal reutilizable · guarda recursos académicos y vincúlalos a tus consultas.") +
    panel(
      materialEditing ? "Editar material" : "Agregar material",
      `<p>Agrega un enlace, un archivo o ambos. Puedes guardar un extracto para que la IA lo consulte de forma explícita.</p><div class="grid"><div><label>Título</label><input id="matTitle" value="${esc(m.title || "")}" placeholder="Ej. Guía de exploración abdominal"></div><div><label>Tipo de recurso</label><select id="matType">${opt(materialTypes, m.type || "Guía clínica")}</select></div><div><label>Tema / sistema</label><select id="matTopic">${opt(materialTopics, m.topic || "General")}</select></div><div><label>Enlace (URL)</label><input id="matUrl" type="url" value="${esc(m.url || "")}" placeholder="https://..."></div></div><label>Archivo (opcional; uno por registro, máximo 10 MB)</label><input id="matFile" type="file" accept="${Object.keys(
        materialMime,
      )
        .map((x) => "." + x)
        .join(
          ",",
        )}">${f ? `<p class="note">Archivo actual: ${esc(f.name)} (${materialSize(f.size)}). Si eliges otro, se sustituirá.</p><label><input id="matRemoveFile" type="checkbox"> Quitar archivo actual</label>` : ""}<p class="note">PDF, Word, PowerPoint, Excel, imágenes y texto. Para TXT, MD y CSV puedes extraer texto localmente con el botón de abajo.</p><label>Referencia bibliográfica (opcional)</label><textarea id="matCitation" placeholder="APA 7 / Vancouver / referencia libre">${esc(m.citation || "")}</textarea><label>Página(s) o sección del extracto</label><input id="matLocator" value="${esc(m.locator || "")}" placeholder="Ej. pp. 25–27, Exploración abdominal"><label>Extracto de consulta (opcional, hasta 8 000 caracteres)</label><textarea id="matExcerpt" maxlength="8000" style="min-height:120px" placeholder="Pega el contenido pertinente del documento o enlace. La IA solo recibirá este texto si tú lo autorizas.">${esc(m.excerpt || "")}</textarea><button onclick="materialReadText()">Extraer texto de TXT / MD / CSV seleccionado</button><label>Notas personales (no se envían a IA)</label><textarea id="matNotes" placeholder="Qué explica, para qué consultarlo...">${esc(m.notes || "")}</textarea><div class="row"><button class="primary" id="matSave" onclick="materialSave()">${materialEditing ? "Guardar cambios" : "+ Guardar material"}</button>${materialEditing ? "<button onclick=\"materialEditing='';renderMain()\">Cancelar</button>" : ""}</div><p class="note">No adjuntes expedientes identificables ni material que no tengas autorización para conservar o compartir. Los archivos permanecen en memoria, no se suben automáticamente.</p>`,
    ) +
    panel(
      "Mis materiales (" + materialList().length + ")",
      `<p class="muted">Archivos: ${materialSize(materialBytes())} / 30 MB · ${c() ? "Marca «Vincular a esta consulta» para seleccionarlos." : "Crea una consulta para vincular materiales a un caso."}</p><div class="grid"><input aria-label="Buscar materiales" placeholder="Buscar título, tema, notas o archivo" value="${esc(materialQuery)}" oninput="materialQuery=this.value;materialRenderList()"><select aria-label="Filtrar tema" onchange="materialFilter=this.value;materialRenderList()"><option value="">Todos los temas</option>${materialTopics.map((t) => `<option ${materialFilter === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div><div id="materialItems">${materialItems()}</div>`,
    ) +
    panel(
      "Guardar biblioteca y expedientes",
      `<p>Los materiales y sus archivos forman parte del respaldo cifrado de la sesión. Guarda un respaldo antes de cerrar o recargar. Para recuperarlo, usa Expedientes → Recuperar respaldo cifrado. Restaurar sustituye toda la sesión.</p><input id="pwd" type="password" autocomplete="new-password" placeholder="Contraseña de al menos 12 caracteres"><div class="row"><button onclick="backup()">Descargar respaldo cifrado</button><button onclick="go('exp')">Recuperar respaldo</button></div><p class="note">No hay almacenamiento automático ni sincronización en la nube. Los archivos pueden aumentar el tamaño del respaldo.</p>`,
    )
  );
}
function materialItems() {
  let a = materialList().filter(
    (m) =>
      (!materialFilter || m.topic === materialFilter) &&
      norm([m.title, m.topic, m.type, m.url, m.file?.name, m.notes, m.citation].join(" ")).includes(norm(materialQuery)),
  );
  let chosen = selectedMaterials().map((m) => m.id);
  return a.length
    ? a
        .map((m) => {
          let k = esc(m.id);
          return `<section class="panel" style="margin:12px 0;padding:14px"><div class="row"><strong>${esc(m.title)}</strong><span class="tag">${esc(m.type)}</span><span class="tag">${esc(m.topic)}</span></div>${m.citation ? `<p>${esc(m.citation)}</p>` : ""}${m.url && bibSafeUrl(m.url) ? `<p>${link(bibSafeUrl(m.url), "Abrir enlace de consulta")}</p>` : ""}${m.file ? `<p>${esc(m.file.name)} · ${materialSize(m.file.size)}</p><div class="row">${/^(application\/pdf|image\/|text\/)/.test(m.file.mime) ? `<button data-mid="${k}" onclick="materialOpen(this.dataset.mid)">Ver archivo</button>` : ""}<button data-mid="${k}" onclick="materialDownload(this.dataset.mid)">Descargar archivo</button></div>` : ""}${m.excerpt ? `<details><summary>Extracto guardado${m.locator ? " · " + esc(m.locator) : ""}</summary><pre style="white-space:pre-wrap">${esc(m.excerpt)}</pre></details>` : '<p class="note">Sin extracto para IA; el archivo/enlace solo está disponible para consulta manual.</p>'}${m.notes ? `<p>Notas: ${esc(m.notes)}</p>` : ""}<div class="row">${c() ? `<label><input type="checkbox" data-mid="${k}" ${chosen.includes(m.id) ? "checked" : ""} onchange="materialToggle(this.dataset.mid,this.checked)"> Vincular a esta consulta</label>` : ""}<button data-mid="${k}" onclick="materialEdit(this.dataset.mid)">Editar</button><button class="danger" data-mid="${k}" onclick="materialDelete(this.dataset.mid)">Eliminar</button>${c() && m.citation ? `<button data-mid="${k}" onclick="materialToBib(this.dataset.mid)">Añadir a bibliografía</button>` : ""}</div></section>`;
        })
        .join("")
    : '<p class="muted">No hay materiales que coincidan.</p>';
}
function materialRenderList() {
  if ($("materialItems")) $("materialItems").innerHTML = materialItems();
}
async function materialReadText() {
  let f = $("matFile")?.files[0];
  if (!f || !/\.(txt|md|csv)$/i.test(f.name)) return toast("Selecciona un archivo TXT, MD o CSV.");
  if (f.size > materialLimit) return toast("El archivo supera 10 MB.");
  let target = $("matExcerpt");
  try {
    let text = await f.text();
    if ($("matExcerpt") !== target) return;
    if (target.value && !confirm("¿Sustituir el extracto escrito?")) return;
    target.value = text.slice(0, 8000);
    toast(
      text.length > 8000 ? "Se extrajeron los primeros 8 000 caracteres; revisa el recorte." : "Texto extraído; revísalo antes de guardar.",
    );
  } catch {
    toast("No se pudo leer el archivo.");
  }
}
async function materialSave() {
  if (materialBusy) return;
  let old = materialList().find((m) => m.id === materialEditing),
    f = $("matFile").files[0],
    url = $("matUrl").value.trim(),
    title = $("matTitle").value.trim() || f?.name || old?.title || "",
    remove = $("matRemoveFile")?.checked,
    excerpt = $("matExcerpt").value.trim().slice(0, 8000),
    m = {
      id: old?.id || id(),
      title,
      type: $("matType").value,
      topic: $("matTopic").value,
      url,
      citation: $("matCitation").value.trim(),
      locator: $("matLocator").value.trim(),
      excerpt,
      notes: $("matNotes").value.trim(),
      file: remove ? null : old?.file || null,
    };
  if (!title) return toast("Introduce un título.");
  if (url && !bibSafeUrl(url)) return toast("Introduce un enlace HTTP o HTTPS válido.");
  if (!f && !m.file && !url && !excerpt) return toast("Añade al menos un archivo, enlace o extracto.");
  if (f) {
    let ext = f.name.split(".").pop().toLowerCase();
    if (!materialMime[ext]) return toast("Formato no admitido.");
    if (f.size > materialLimit || f.size < 1) return toast("El archivo debe tener entre 1 byte y 10 MB.");
    if (materialBytes() - (old?.file?.size || 0) + f.size > materialTotal)
      return toast("Límite total de 30 MB; elimina un archivo o guarda un respaldo separado.");
    materialBusy = true;
    let activeDb = db;
    try {
      m.file = { name: f.name, size: f.size, mime: materialMime[ext], data: b64(await f.arrayBuffer()) };
      if (db !== activeDb) return toast("La sesión cambió; vuelve a agregar el archivo.");
    } catch {
      return toast("No se pudo leer el archivo.");
    } finally {
      materialBusy = false;
    }
  }
  if (!Array.isArray(db.materials)) db.materials = [];
  let pos = db.materials.findIndex((a) => a.id === m.id);
  if (pos < 0) db.materials.push(m);
  else db.materials[pos] = m;
  materialEditing = "";
  persist();
  if (page === "material") renderMain();
  toast("Material guardado en la sesión.");
}
function materialEdit(k) {
  materialEditing = k;
  renderMain();
  window.scrollTo(0, 0);
}
function materialToggle(k, checked) {
  let x = c();
  if (!x || !materialList().some((m) => m.id === k)) return;
  let set = new Set(x.materialIds || []);
  checked ? set.add(k) : set.delete(k);
  x.materialIds = [...set];
  persist();
  toast(checked ? "Material vinculado a esta consulta." : "Material desvinculado.");
}
function materialDelete(k) {
  if (!confirm("¿Eliminar el material de la biblioteca y desvincularlo de todas las consultas?")) return;
  db.materials = materialList().filter((m) => m.id !== k);
  for (let p of db.patients) for (let v of p.visits) if (Array.isArray(v.materialIds)) v.materialIds = v.materialIds.filter((i) => i !== k);
  if (materialEditing === k) materialEditing = "";
  persist();
  renderMain();
}
function materialBlob(k) {
  let f = materialList().find((m) => m.id === k)?.file;
  if (!f) return null;
  let mime = materialMime[String(f.name).split(".").pop().toLowerCase()];
  if (!mime || typeof f.data !== "string") return null;
  return { file: f, blob: new Blob([un64(f.data)], { type: mime }) };
}
function materialDownload(k) {
  try {
    let b = materialBlob(k);
    if (b) dl(b.blob, b.file.name);
    else toast("Archivo no disponible.");
  } catch {
    toast("Archivo dañado o no disponible.");
  }
}
function materialOpen(k) {
  try {
    let b = materialBlob(k);
    if (!b || !/^(application\/pdf|image\/|text\/)/.test(b.blob.type)) return toast("Descarga este archivo para abrirlo.");
    let u = URL.createObjectURL(b.blob);
    let a = document.createElement("a");
    a.href = u;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 120000);
  } catch {
    toast("No se pudo abrir el archivo.");
  }
}
function materialToBib(k) {
  let m = materialList().find((m) => m.id === k),
    x = c();
  if (!x || !m?.citation) return;
  let refs = bibList(x);
  if (refs.some((b) => b.reference === m.citation && b.url === (m.url || ""))) return toast("La referencia ya existe.");
  x.bibliography = refs;
  refs.push({ reference: m.citation, url: m.url || "", topic: "Otros" });
  persist();
  toast("Referencia agregada a la bibliografía de esta consulta.");
}
