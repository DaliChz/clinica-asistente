// Tablet edition · pages (Expedientes, Asistente de IA, Configuración), layout toggles, dictation.
"use strict";

const APP_VERSION = "12.0";
sections.push(["config", "Configuración"]);

// ---- Configuration page ----
function configPage() {
  let s = settings(),
    u = s.usage?.month === new Date().toISOString().slice(0, 7) ? s.usage : { requests: 0, input: 0, output: 0 },
    models = s.models || (s.model ? [s.model] : []),
    d = daysSinceBackup();
  return (
    heading("Configuración", "Todo se guarda solo en esta tablet.") +
    panel(
      "Inteligencia artificial · OpenAI",
      `<p>Con tu clave, la IA responde dentro de la aplicación. La clave se guarda únicamente en esta tablet.</p>
      <label for="cfgKey">Clave de API (empieza con sk-)</label>
      <div class="row"><input id="cfgKey" class="grow" type="password" autocomplete="off" spellcheck="false" value="${esc(s.apiKey || "")}" placeholder="sk-…"><button onclick="let k=$('cfgKey');k.type=k.type==='password'?'text':'password'">Mostrar</button><button class="primary" onclick="loadModels()">Guardar y comprobar</button></div>
      <p id="cfgStatus" class="note" role="status">${s.apiKey ? "Clave guardada." : "Sin clave."}</p>
      ${
        models.length
          ? `<label for="cfgModel">Modelo</label><select id="cfgModel" onchange="saveSettings({model:this.value});toast('Modelo guardado');renderMain()"><option value="">Elige un modelo</option>${models.map((m) => `<option ${m === s.model ? "selected" : ""}>${esc(m)}</option>`).join("")}</select><p class="note">Recomendado: <b>gpt-6.2-sol</b> (buen razonamiento clínico a precio medio). Los «terra», «luna», «mini» y «nano» cuestan menos pero razonan menos; «astra» y «pro» son mucho más caros. Evita los que OpenAI retira (gpt-5, gpt-5-mini, o3). Consulta los precios en ${link("https://openai.com/api/pricing/", "openai.com/api/pricing")}. Puedes cambiar de modelo cuando quieras.</p>`
          : ""
      }
      <p><b>Uso este mes:</b> ${u.requests} solicitudes · ${u.input.toLocaleString("es-MX")} tokens de entrada · ${u.output.toLocaleString("es-MX")} de salida. ${link("https://platform.openai.com/usage", "Ver gasto real")}</p>
      <details><summary>Cómo obtener la clave (la suscripción de ChatGPT no incluye la API)</summary><ol>
      <li>Entra a ${link("https://platform.openai.com/", "platform.openai.com")} con la misma cuenta de ChatGPT.</li>
      <li>En ${link("https://platform.openai.com/settings/organization/billing/overview", "Billing")}, agrega un método de pago y compra crédito (el mínimo es de unos 5 USD). La API es de prepago y se cobra aparte de ChatGPT Plus.</li>
      <li>Deja <b>desactivada la recarga automática</b> (auto-recharge): así nunca se cobra más de lo que compraste; al acabarse el saldo, la IA simplemente deja de responder. Un límite en ${link("https://platform.openai.com/settings/organization/limits", "Limits")} solo hace falta si activas la recarga automática.</li>
      <li>En ${link("https://platform.openai.com/api-keys", "API keys")}, pulsa «Create new secret key», cópiala y pégala arriba. Solo se muestra una vez.</li>
      <li>Pulsa «Guardar y comprobar» y elige un modelo.</li></ol></details>`,
    ) +
    fuelPanel() +
    panel(
      "Respaldo",
      `<p>Los expedientes se guardan solos en la tablet, pero se pierden si se borran los datos de Chrome o se restablece el equipo. El respaldo crea un archivo cifrado con tu contraseña. No necesitas enlace ni correo: al pulsar «Crear respaldo ahora» se abre el menú de Android para compartir; elige <b>Drive</b>, escoge la carpeta y pulsa <b>Guardar</b>.</p>
      <p><b>Último respaldo:</b> ${d === null ? "nunca" : d === 0 ? "hoy" : "hace " + d + " día(s)"}.</p>
      <label for="cfgPwd">Contraseña de respaldo (mínimo 12 caracteres; ${s.backupPwd ? "ya definida, escribe otra para cambiarla" : "todavía no definida"})</label>
      <div class="row"><input id="cfgPwd" class="grow" type="password" autocomplete="new-password"><button onclick="let v=$('cfgPwd').value;if(v.length<12)return toast('Usa al menos 12 caracteres.');saveSettings({backupPwd:v});$('cfgPwd').value='';toast('Contraseña guardada');renderMain()">Guardar contraseña</button></div>
      <p class="note">Anótala en un lugar seguro: sin ella no se puede abrir el respaldo y no hay forma de recuperarla.</p>
      <div class="row"><button class="primary" onclick="quickBackup()">Crear respaldo ahora</button></div>
      <h3>Restaurar</h3><input type="file" id="restore" accept=".clinica,.json,.txt"><button onclick="restoreFile()">Importar respaldo</button><p class="note">Reemplaza todos los expedientes de la tablet. También acepta respaldos de la versión 10.</p>`,
    ) +
    panel(
      "Aplicación",
      `<p>Clínica / Asistente · versión ${APP_VERSION} (tablet). <span id="cfgStorage" class="muted"></span></p><div class="row"><button onclick="checkUpdate()">Buscar actualización</button></div>`,
    )
  );
}
async function showStorageInfo() {
  let el = $("cfgStorage");
  if (!el || !navigator.storage?.estimate) return;
  let [e, persisted] = await Promise.all([navigator.storage.estimate(), navigator.storage.persisted?.()]);
  el.textContent = `Espacio usado: ${materialSize(e.usage || 0)}. ${persisted ? "Almacenamiento protegido contra borrado automático." : "Instala la app en la pantalla de inicio para proteger el almacenamiento."}`;
}
async function checkUpdate() {
  let reg = await navigator.serviceWorker?.getRegistration();
  if (!reg) return location.reload();
  await reg.update();
  toast("Buscando actualización…");
  setTimeout(() => location.reload(), 1500);
}

// ---- Page routing for the tablet pages ----
const prevRenderTablet = renderMain;
renderMain = function () {
  let x = c();
  if (page === "exp") $("main").innerHTML = expPanel();
  else if (page === "config") {
    $("main").innerHTML = configPage();
    showStorageInfo();
  } else if (page === "ai" && x) $("main").innerHTML = aiPage(x);
  else {
    prevRenderTablet();
    if (page === "present" && x) tuneOralPanel();
    if (page === "export") {
      let pwd = $("pwd")?.closest(".panel");
      if (pwd)
        pwd.innerHTML = `<h2>Respaldo cifrado</h2>${backupReminder()}<p>Los expedientes se guardan automáticamente en la tablet. El respaldo protege contra la pérdida de datos de Chrome o de la tablet.</p><div class="row"><button class="primary" onclick="quickBackup()">Crear respaldo ahora</button><button onclick="go('config')">Contraseña y restauración</button></div><details><summary>Respaldo con otra contraseña</summary><input id="pwd" type="password" autocomplete="new-password" placeholder="Contraseña de al menos 12 caracteres"><button onclick="backup()">Crear respaldo con esta contraseña</button></details>`;
    }
  }
};

// ---- Layout: collapsible menu and help panel ----
const wide = () => matchMedia("(min-width: 1181px)").matches;
const narrow = () => matchMedia("(max-width: 760px)").matches;
function toggleNav() {
  if (narrow()) document.body.classList.toggle("nav-open");
  else {
    document.body.classList.toggle("nav-off");
    saveSettings({ navOff: document.body.classList.contains("nav-off") });
  }
}
function toggleSide() {
  if (wide()) {
    document.body.classList.toggle("side-off");
    saveSettings({ sideOff: document.body.classList.contains("side-off") });
  } else document.body.classList.toggle("side-open");
}
function closeDrawers() {
  document.body.classList.remove("nav-open", "side-open");
}
function applyUiPrefs() {
  let s = settings();
  document.body.classList.toggle("nav-off", !!s.navOff);
  document.body.classList.toggle("side-off", !!s.sideOff);
}
const prevGoTablet = go;
go = function (p) {
  closeDrawers();
  prevGoTablet(p);
};

// ---- Dictation: ask once, not every time ----
dictate = function (k) {
  let R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return toast("Dictado no disponible en este navegador. Usa el micrófono del teclado.");
  if (!settings().dictOk) {
    if (!confirm("El dictado usa el servicio de voz de Google (requiere internet). ¿Activarlo?")) return;
    saveSettings({ dictOk: true });
  }
  let r = new R();
  r.lang = "es-MX";
  r.onstart = () => toast("Escuchando… habla ahora.");
  r.onresult = (e) => {
    let x = $(k);
    if (!x) return;
    x.value += (x.value ? " " : "") + e.results[0][0].transcript;
    x.dispatchEvent(new Event("input", { bubbles: true }));
  };
  r.onerror = (e) => toast(e.error === "no-speech" ? "No se escuchó nada." : "No fue posible usar el micrófono.");
  r.start();
};
