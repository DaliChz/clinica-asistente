// Tablet edition · AI answers inside the app, calling the OpenAI API directly from the tablet.
// Replaces v10's local Python server (/api/review). The key lives only in this device's localStorage.
// Every request is de-identified first: ID_KEYS fields are dropped and the patient's name,
// address, phone, bed and birth date are masked anywhere they appear in free text.
"use strict";

const OPENAI_URL = "https://api.openai.com/v1";
const AI_FORMAT =
  "\n\nFormato de salida: texto plano en español, sin Markdown (no uses asteriscos, almohadillas ni tablas). Usa encabezados numerados y viñetas con guion.";
const AI_PROMPTS = {
  review: promptAI.replace(/\s*CASO:\s*$/, ""),
  presentation: oralPrompt,
  section: scopePrompt,
};

// ---- De-identification ----
function idLabels() {
  return new Set(fields.ficha.filter(([k]) => ID_KEYS.has(k)).map((a) => a[1]));
}
function stripIdKeys(o, labels = idLabels()) {
  if (Array.isArray(o)) return o.map((v) => stripIdKeys(v, labels));
  if (o && typeof o === "object")
    return Object.fromEntries(
      Object.entries(o)
        .filter(([k]) => !ID_KEYS.has(k) && !labels.has(k))
        .map(([k, v]) => [k, stripIdKeys(v, labels)]),
    );
  return o;
}
const accentClass = { a: "[aáàä]", e: "[eéèë]", i: "[iíìï]", o: "[oóòö]", u: "[uúùü]", n: "[nñ]" };
function looseRegex(word) {
  let body = norm(word)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/[aeioun]/g, (ch) => accentClass[ch]);
  return new RegExp("(^|[^\\p{L}\\p{N}])(" + body + ")(?=$|[^\\p{L}\\p{N}])", "giu");
}
function identifierTerms() {
  let p = patient(),
    out = new Set();
  for (let v of p?.visits || []) {
    let f = v.f || {};
    for (let k of NAME_KEYS) for (let w of String(f[k] || "").split(/\s+/)) if (w.length >= 3) out.add(w);
    for (let k of ["domicilio", "telefono", "cama", "alias", "lnac"]) if (String(f[k] || "").trim().length >= 3) out.add(String(f[k]).trim());
    if (f.fnac) {
      out.add(f.fnac);
      let [y, m, d] = f.fnac.split("-");
      if (d) out.add(`${d}/${m}/${y}`);
    }
  }
  return [...out].sort((a, b) => b.length - a.length);
}
function scrubText(t) {
  for (let w of identifierTerms()) t = t.replace(looseRegex(w), "$1[dato omitido]");
  return t;
}
// Accepts the JSON the app prepares (or text the user edited) and returns a de-identified string.
function deidentify(text) {
  let t = String(text || "");
  try {
    t = JSON.stringify(stripIdKeys(JSON.parse(t)), null, 2);
  } catch {}
  return scrubText(t);
}

// ---- API ----
function apiError(status, j) {
  let m = j?.error?.message || "";
  if (status === 401) return Error("La clave de API no es válida. Revísala en Configuración.");
  if (status === 429)
    return Error(/quota|billing|credit/i.test(m) ? "Sin saldo en la cuenta de OpenAI. Agrega crédito en Billing." : "Demasiadas solicitudes; espera un momento.");
  if (status === 404 || /model/i.test(m)) return Error("Modelo no disponible para tu cuenta (" + m + "). Elige otro en Configuración.");
  return Error(m || "Error " + status + " del servicio de IA");
}
function countUsage(inTok = 0, outTok = 0, target = null) {
  let month = new Date().toISOString().slice(0, 7),
    u = settings().usage;
  if (u?.month !== month) u = { month, requests: 0, input: 0, output: 0 };
  u.requests++;
  u.input += inTok;
  u.output += outTok;
  saveSettings({ usage: u });
  recordFuel(inTok, outTok, target);
}
// caseText: a string, or an array of {role:"user"|"assistant", content} for a conversation.
// opts.instructions replaces the task prompt (used for JSON extraction, chat and orientation).
async function aiRequest(task, caseText, opts = {}) {
  let s = settings(),
    target = patient(); // usage is charged to the history that was open when the request started
  if (!navigator.onLine) throw Error("Sin conexión a internet.");
  if (!s.apiKey) throw Error("Falta la clave de OpenAI: ve a Configuración.");
  if (!s.model) throw Error("Elige un modelo en Configuración.");
  let input = Array.isArray(caseText) ? caseText.map((m) => ({ role: m.role, content: deidentify(m.content) })) : deidentify(caseText),
    instructions = opts.instructions || AI_PROMPTS[task] + AI_FORMAT,
    headers = { "Content-Type": "application/json", Authorization: "Bearer " + s.apiKey },
    ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 180000);
  try {
    // Responses API first (store:false keeps the request out of OpenAI's stored logs).
    let r = await fetch(OPENAI_URL + "/responses", {
        method: "POST",
        headers,
        signal: ctrl.signal,
        body: JSON.stringify({ model: s.model, instructions, input, store: false }),
      }),
      j = await r.json().catch(() => ({}));
    if (r.ok) {
      let text = (j.output || [])
        .filter((o) => o.type === "message")
        .flatMap((o) => o.content || [])
        .filter((c) => c.type === "output_text")
        .map((c) => c.text)
        .join("\n")
        .trim();
      countUsage(j.usage?.input_tokens, j.usage?.output_tokens, target);
      if (!text) throw Error(j.status === "incomplete" ? "La respuesta quedó incompleta; intenta de nuevo." : "La IA no devolvió texto.");
      return text;
    }
    if (r.status === 401 || r.status === 429) throw apiError(r.status, j);
    // Some models only support Chat Completions.
    let r2 = await fetch(OPENAI_URL + "/chat/completions", {
        method: "POST",
        headers,
        signal: ctrl.signal,
        body: JSON.stringify({
          model: s.model,
          messages: [{ role: "system", content: instructions }, ...(Array.isArray(input) ? input : [{ role: "user", content: input }])],
        }),
      }),
      j2 = await r2.json().catch(() => ({}));
    if (!r2.ok) throw apiError(r2.status, j2);
    countUsage(j2.usage?.prompt_tokens, j2.usage?.completion_tokens, target);
    return String(j2.choices?.[0]?.message?.content || "").trim() || "La IA no devolvió texto.";
  } catch (e) {
    if (e.name === "AbortError") throw Error("La IA tardó demasiado (más de 3 minutos). Intenta de nuevo o usa un modelo más rápido.");
    if (e instanceof TypeError) throw Error("No se pudo conectar con OpenAI. Revisa la conexión a internet.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
async function loadModels() {
  let key = $("cfgKey").value.trim(),
    st = $("cfgStatus");
  if (!key) return (st.textContent = "Pega primero tu clave.");
  st.textContent = "Comprobando la clave…";
  try {
    let r = await fetch(OPENAI_URL + "/models", { headers: { Authorization: "Bearer " + key } }),
      j = await r.json().catch(() => ({}));
    if (!r.ok) throw apiError(r.status, j);
    let models = (j.data || [])
      .filter((m) => /^(gpt|o\d|chatgpt)/i.test(m.id) && !/(audio|realtime|tts|transcribe|search|image|embed|moderation|instruct|codex|computer|dall)/i.test(m.id))
      .sort((a, b) => (b.created || 0) - (a.created || 0))
      .map((m) => m.id);
    if (!models.length) throw Error("Tu cuenta no tiene modelos de texto disponibles.");
    saveSettings({ apiKey: key, models });
    st.textContent = "Clave válida. " + models.length + " modelos disponibles: elige uno abajo.";
    renderMain();
  } catch (e) {
    st.textContent = e instanceof TypeError ? "No se pudo conectar con OpenAI." : e.message;
  }
}

// ---- Case analysis page ("Asistente de IA") ----
const prevPrepareAI = prepareAI;
prepareAI = function () {
  let keep = $("includeMaterials")?.checked,
    t = toast;
  toast = () => {}; // v10 asked to remove identifiers by hand; now automatic
  try {
    prevPrepareAI();
  } finally {
    toast = t;
  }
  if ($("includeMaterials")) $("includeMaterials").checked = !!keep;
  aiText = deidentify(aiText);
  if ($("aiInput")) $("aiInput").value = aiText;
};
callAI = async function () {
  if (!aiText.trim()) prepareAI();
  let btn = $("aiGo");
  if (btn) btn.disabled = true;
  $("aiResult").innerHTML = '<p class="muted">Consultando IA… puede tardar hasta un minuto.</p>';
  try {
    review = await aiRequest("review", aiText);
    $("aiResult").innerHTML = "<pre>" + esc(review) + "</pre>";
  } catch (e) {
    $("aiResult").innerHTML = '<div class="critical">' + esc(e.message) + "</div>";
  } finally {
    if ($("aiGo")) $("aiGo").disabled = false;
  }
};
copyAI = function () {
  if (!aiText.trim()) prepareAI();
  copyText(promptAI + aiText);
};
function aiKeyAlert() {
  let s = settings();
  return s.apiKey && s.model
    ? ""
    : `<div class="alert">La IA aún no está configurada. <button class="mini primary" onclick="go('config')">Ir a Configuración</button></div>`;
}
function aiPage(x) {
  return (
    heading("Asistente de IA", "Análisis del caso completo con OpenAI. Ninguna sugerencia cambia la historia automáticamente.") +
    aiKeyAlert() +
    fuelGauge(true) +
    panel(
      "1. Analizar el caso",
      `<p>La IA recibe los datos clínicos de la consulta activa. Nombre, domicilio, teléfono, cama y fecha de nacimiento se eliminan automáticamente; la edad y el sexo sí se envían.</p><label><input type="checkbox" id="includeMaterials"> Incluir extractos de materiales vinculados (${selectedMaterials().length})</label><div class="row"><button id="aiGo" class="primary" onclick="aiText='';callAI()">Analizar caso con IA</button><button onclick="copyAI()">Copiar solicitud (ChatGPT)</button></div><details><summary>Ver o editar el texto que se envía</summary><p class="note">Si lo editas, se enviará tu versión (también se eliminan los identificadores).</p><textarea id="aiInput" style="min-height:220px" placeholder="Pulsa «Preparar» para ver el texto" oninput="aiText=this.value">${esc(aiText)}</textarea><div class="row"><button class="mini" onclick="prepareAI()">Preparar de nuevo</button><button class="mini" onclick="callAI()">Enviar este texto</button></div></details>`,
    ) +
    panel(
      "2. Sugerencias para revisión",
      `<div id="aiResult"><pre>${esc(review || "Sin respuesta de IA todavía.")}</pre></div><label>Redacción que tú apruebas (solo padecimiento actual)</label><textarea id="approved" placeholder="Pega o edita únicamente el texto verificado">${esc(x.f.redaccion || "")}</textarea><button onclick="setf('redaccion',$('approved').value);toast('Redacción aprobada registrada')">Guardar redacción aprobada</button>`,
    )
  );
}
aiSetup = function () {
  return panel("Configuración de IA", `<p>La clave y el modelo se configuran en <button class="mini" onclick="go('config')">Configuración</button>.</p>`);
};

// ---- Patient presentation ----
const prevOralPrepare = oralPrepare;
oralPrepare = function () {
  prevOralPrepare();
  $("oralInput").value = deidentify($("oralInput").value);
  $("oralStatus").textContent = "Identificadores eliminados. Puedes revisar o editar el texto antes de enviarlo.";
};
oralCopyPrompt = function () {
  if (!$("oralInput").value.trim()) oralPrepare();
  copyText(oralPrompt + "\nCASO:\n" + deidentify($("oralInput").value));
};
oralCall = async function () {
  if (!$("oralInput").value.trim()) oralPrepare();
  let visit = c(),
    status = $("oralStatus"),
    out = $("oralOutput"),
    btn = $("oralGo");
  status.textContent = "Consultando IA… puede tardar hasta un minuto.";
  if (btn) btn.disabled = true;
  try {
    let text = await aiRequest("presentation", $("oralInput").value);
    if (c() !== visit || $("oralOutput") !== out) return;
    out.value = text;
    $("oralApprove").checked = false;
    status.textContent = "Borrador generado. Comprueba cada dato y edita antes de aprobar.";
  } catch (e) {
    status.textContent = e.message;
  } finally {
    if (btn) btn.disabled = false;
  }
};
function tuneOralPanel() {
  let m = $("main");
  let consent = $("oralConsent")?.closest("label"); // v10 code still writes to this checkbox: hide, don't remove
  if (consent) consent.hidden = true;
  for (let b of m.querySelectorAll("button")) {
    let a = b.getAttribute("onclick") || "";
    if (a === "oralCall()") Object.assign(b, { id: "oralGo", textContent: "Generar presentación con IA" });
    if (a === "oralPrepare()") b.textContent = "Ver texto para IA";
    if (a === "oralCopyPrompt()") b.textContent = "Copiar solicitud (ChatGPT)";
  }
  for (let p of m.querySelectorAll("p.note")) if (/servidor del ZIP/.test(p.textContent)) p.textContent = "Los identificadores se eliminan automáticamente antes de enviar.";
  let input = $("oralInput");
  if (input) input.placeholder = "Opcional: pulsa «Ver texto para IA» para revisar lo que se enviará.";
}

// ---- "Consultar IA sobre este apartado" (v10, inside each section) ----
const prevScopeReview = scopeReview;
scopeReview = function () {
  let d = prevScopeReview(),
    data = d.querySelector(".scope-data"),
    out = d.querySelector(".scope-result"),
    call = d.querySelector(".scope-call"),
    prepare = () => (data.value = deidentify(JSON.stringify(scopedContext(), null, 2)));
  let consent = d.querySelector(".scope-consent")?.closest("label");
  if (consent) consent.hidden = true;
  d.querySelector("p.note").textContent =
    "Envía este apartado a la IA con el resto del caso como contexto (sin identificadores). Las sugerencias no se guardan como hallazgos.";
  data.placeholder = "Opcional: pulsa «Ver texto» para revisar lo que se enviará.";
  Object.assign(d.querySelector(".scope-prepare"), { textContent: "Ver texto", onclick: prepare });
  d.querySelector(".scope-copy").onclick = () => copyText(scopePrompt + "\n\n" + (data.value.trim() ? deidentify(data.value) : prepare()));
  call.textContent = "Consultar IA";
  call.onclick = async () => {
    if (!data.value.trim()) prepare();
    call.disabled = true;
    out.textContent = "Consultando IA…";
    try {
      out.textContent = await aiRequest("section", data.value);
    } catch (e) {
      out.textContent = e.message;
    } finally {
      call.disabled = false;
    }
  };
  return d;
};
