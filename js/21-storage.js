// Tablet edition · automatic saving on the device (IndexedDB) and encrypted backups.
// Records: IndexedDB "clinica" / store "kv" / keys "db" (cases) and "materials" (library, saved only when it changes).
// Settings (API key, model, backup password, last backup): localStorage "clinica.settings".
"use strict";

const store = (() => {
  let opening;
  const open = () =>
    (opening ??= new Promise((res, rej) => {
      const r = indexedDB.open("clinica", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
  const run = async (mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction("kv", mode),
        req = fn(t.objectStore("kv"));
      t.oncomplete = () => res(req.result);
      t.onerror = t.onabort = () => rej(t.error || Error("Transacción cancelada"));
    });
  };
  return { get: (k) => run("readonly", (s) => s.get(k)), set: (k, v) => run("readwrite", (s) => s.put(v, k)) };
})();

function settings() {
  try {
    return JSON.parse(localStorage.getItem("clinica.settings")) || {};
  } catch {
    return {};
  }
}
function saveSettings(patch) {
  localStorage.setItem("clinica.settings", JSON.stringify({ ...settings(), ...patch }));
}

let saveTimer = null,
  dirty = false,
  storageBroken = false,
  materialsSaved = "";
function materialsSig() {
  return JSON.stringify(materialList().map((m) => ({ ...m, file: m.file ? [m.file.name, m.file.size, m.file.data?.length] : null })));
}
function setStatus(text, warn = false) {
  let s = $("status");
  if (!s) return;
  s.textContent = text;
  s.classList.toggle("warn", warn);
}
async function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!dirty) return;
  if (storageBroken) return setStatus("⚠ Sin guardar: error al leer datos previos", true);
  dirty = false;
  let { materials, ...rest } = db;
  try {
    await store.set("db", rest);
    localStorage.removeItem("clinica.pending");
    let sig = materialsSig();
    if (sig !== materialsSaved) {
      await store.set("materials", Array.isArray(materials) ? materials : []);
      materialsSaved = sig;
    }
    setStatus("Guardado " + new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }));
    updateBackupBadge();
  } catch (e) {
    dirty = true;
    setStatus("⚠ No se pudo guardar", true);
    toast("Error al guardar en la tablet: " + (e?.message || e));
  }
}
persist = function () {
  dirty = true;
  let p = patient();
  if (p) p.updated = Date.now();
  saveSettings({ lastChange: Date.now() });
  setStatus("Guardando…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 400);
};
// Android may close the app at any moment once it is in the background, and an IndexedDB write
// started while the page unloads can be cut off. So: write a synchronous copy to localStorage
// first (restored on next start if the IndexedDB save did not finish), then save normally.
function flushNow() {
  if (!dirty || storageBroken) return;
  let { materials, ...rest } = db;
  try {
    localStorage.setItem("clinica.pending", JSON.stringify(rest));
  } catch {}
  saveNow();
}
document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flushNow());
window.addEventListener("pagehide", flushNow);

async function loadStored() {
  try {
    let [d, m] = await Promise.all([store.get("db"), store.get("materials")]);
    if (d && Array.isArray(d.patients)) db = { ...d, materials: Array.isArray(m) ? m : [] };
    materialsSaved = materialsSig();
    let pending = localStorage.getItem("clinica.pending");
    if (pending) {
      let j = null;
      try {
        j = JSON.parse(pending);
      } catch {
        localStorage.removeItem("clinica.pending");
      }
      if (Array.isArray(j?.patients)) {
        db = { ...j, materials: db.materials || [] };
        dirty = true;
        await saveNow();
      }
    }
    setStatus(db.patients.length ? "Datos cargados de la tablet" : "Guardado automático activo");
  } catch (e) {
    // Never overwrite stored records we could not read.
    storageBroken = true;
    setStatus("⚠ Error al leer datos", true);
    alert("No se pudieron leer los expedientes guardados (" + (e?.message || e) + "). No se guardarán cambios para no sobrescribirlos. Recarga la aplicación.");
  }
  try {
    await navigator.storage?.persist?.();
  } catch {}
}

// ---- Encrypted backups (same format as v10, so old backups still restore) ----
async function backupBlob(pwd) {
  let s = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12)),
    k = await keyFor(pwd, s),
    data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(db)));
  return new Blob([JSON.stringify({ version: 1, salt: b64(s), iv: b64(iv), data: b64(data) })], { type: "text/plain" });
}
async function deliverBackup(blob) {
  let name = "respaldo-clinica-" + new Date().toLocaleDateString("en-CA") + ".json",
    file = new File([blob], name, { type: "text/plain" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return true;
    } catch (e) {
      if (e.name === "AbortError") return false;
    }
  }
  dl(blob, name);
  return true;
}
async function quickBackup() {
  let pwd = settings().backupPwd;
  if (!pwd) {
    go("config");
    return toast("Primero define una contraseña de respaldo.");
  }
  if (!db.patients.length && !materialList().length) return toast("Aún no hay datos que respaldar.");
  try {
    await saveNow();
    toast("Preparando respaldo cifrado…");
    if (await deliverBackup(await backupBlob(pwd))) {
      saveSettings({ lastBackup: Date.now() });
      updateBackupBadge();
      if (page === "exp" || page === "config") renderMain();
      toast("Respaldo creado. Guárdalo en Google Drive o en otro lugar seguro.");
    }
  } catch (e) {
    toast("No se pudo crear el respaldo: " + (e?.message || e));
  }
}
// v10's manual backup (export page) keeps working, now through the share sheet too.
backup = async function () {
  let p = $("pwd")?.value || "";
  if (p.length < 12) return toast("Usa al menos 12 caracteres.");
  try {
    await saveNow();
    if (await deliverBackup(await backupBlob(p))) {
      $("pwd").value = "";
      saveSettings({ lastBackup: Date.now() });
      updateBackupBadge();
      toast("Respaldo cifrado generado.");
    }
  } catch {
    toast("No se pudo cifrar el respaldo.");
  }
};
function daysSinceBackup() {
  let t = settings().lastBackup;
  return t ? Math.floor((Date.now() - t) / 864e5) : null;
}
function backupDue() {
  let s = settings(),
    d = daysSinceBackup();
  return db.patients.length > 0 && (s.lastChange || 0) > (s.lastBackup || 0) && (d === null || d >= 3);
}
function updateBackupBadge() {
  let b = $("backupBtn");
  if (!b) return;
  b.classList.toggle("due", backupDue());
  let d = daysSinceBackup();
  b.title = d === null ? "Nunca se ha creado un respaldo" : "Último respaldo: hace " + d + " día(s)";
}
function backupReminder() {
  if (!backupDue()) return "";
  let d = daysSinceBackup();
  return `<div class="alert">${d === null ? "Todavía no has creado ningún respaldo." : `Último respaldo hace ${d} días.`} Si se borran los datos de Chrome o se reinicia la tablet, se perderían los expedientes. <button class="primary mini" onclick="quickBackup()">Crear respaldo ahora</button></div>`;
}
