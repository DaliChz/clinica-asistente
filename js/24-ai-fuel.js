// Tablet edition · AI "fuel gauge": like a car's trip computer.
// Tank = OpenAI credit (USD). Consumption = tokens per clinical history. Range = histories left.
// Tokens come from each OpenAI response; USD comes from the model's price (entered by the user)
// or, when no price is entered, from a rate learned by comparing two balance readings.
// Per-history counters live in settings (not in the expediente), so deleting a patient keeps the average.
"use strict";

const fmtTok = (n) => Math.round(n || 0).toLocaleString("es-MX");
const fmtUsd = (v) => (v == null ? "—" : v > 0 && v < 0.1 ? "$" + v.toFixed(3) : "$" + v.toFixed(2));

// USD for a number of tokens with the current model: the price the user entered (corrected by the
// calibration factor), otherwise the learned blended rate, otherwise unknown (usd 0, priced false).
function aiCost(inTok, outTok, s = settings()) {
  let pr = s.prices?.[s.model],
    f = s.fuel || {};
  if (pr) {
    let raw = (inTok * pr.in + outTok * pr.out) / 1e6;
    return { priced: true, raw, usd: raw * (f.factor || 1) };
  }
  return { priced: false, raw: 0, usd: f.rate ? (inTok + outTok) * f.rate : null };
}

// Called once per AI answer (from countUsage), with the patient that was active when the request started.
function recordFuel(inTok, outTok, p) {
  let s = settings(),
    cost = aiCost(inTok, outTok, s),
    usd = cost.usd || 0,
    patch = {};
  if (p) {
    let hist = { ...(s.aiHist || {}) },
      h = hist[p.id] || { calls: 0, in: 0, out: 0, usd: 0 };
    hist[p.id] = { calls: h.calls + 1, in: h.in + inTok, out: h.out + outTok, usd: h.usd + usd, demo: !!p.demo };
    patch.aiHist = hist;
  }
  if (s.fuel) {
    let f = s.fuel;
    patch.fuel = { ...f, usd: f.usd + usd, raw: (f.raw || 0) + cost.raw, unpriced: (f.unpriced || 0) + (cost.priced ? 0 : inTok + outTok) };
  }
  saveSettings(patch);
  updateFuelChip();
}

function fuelStats() {
  let s = settings(),
    f = s.fuel,
    all = Object.values(s.aiHist || {}).filter((h) => h.calls && !h.demo),
    n = all.length,
    avgIn = n ? all.reduce((a, h) => a + h.in, 0) / n : 0,
    avgOut = n ? all.reduce((a, h) => a + h.out, 0) / n : 0,
    avgUsd = n ? aiCost(avgIn, avgOut, s).usd : null,
    left = f ? Math.max(0, f.balance - f.usd) : null,
    range = left != null && avgUsd > 0 ? Math.floor(left / avgUsd) : null,
    cur = patient() && s.aiHist?.[patient().id];
  return { s, f, n, avgTok: avgIn + avgOut, avgUsd, left, range, pct: f?.balance > 0 ? left / f.balance : null, cur, priced: !!s.prices?.[s.model] };
}

// The user types the balance OpenAI shows. If it went down since the last reading and nothing was
// added in between, the difference teaches the app the real cost (calibration factor or learned rate).
function setFuelBalance() {
  let v = parseFloat(String($("fuelBal").value).replace(",", "."));
  if (!(v >= 0)) return toast("Escribe el saldo en dólares, por ejemplo 5 o 4.82");
  let f = settings().fuel,
    factor = f?.factor || 1,
    rate = f?.rate || null,
    drop = f ? f.balance - v : 0,
    learned = "";
  if (f && drop > 0) {
    if (f.raw > 0.01 && !f.unpriced) {
      factor = Math.min(4, Math.max(0.25, drop / f.raw));
      learned = " Precisión ajustada con tu consumo real.";
    } else if (!f.raw && f.unpriced > 5000) {
      rate = drop / f.unpriced;
      learned = " Costo por token aprendido de tu consumo real.";
    }
  }
  saveSettings({ fuel: { balance: v, at: Date.now(), usd: 0, raw: 0, unpriced: 0, factor, rate } });
  toast("Saldo guardado." + learned);
  renderMain();
  updateFuelChip();
}
function setFuelPrices() {
  let s = settings(),
    pin = parseFloat(String($("priceIn").value).replace(",", ".")),
    pout = parseFloat(String($("priceOut").value).replace(",", "."));
  if (!s.model) return toast("Elige primero un modelo.");
  let prices = { ...(s.prices || {}) };
  if (pin >= 0 && pout >= 0) prices[s.model] = { in: pin, out: pout };
  else if (!$("priceIn").value && !$("priceOut").value) delete prices[s.model];
  else return toast("Escribe ambos precios en dólares por millón de tokens.");
  saveSettings({ prices });
  toast("Precios guardados para " + s.model);
  renderMain();
  updateFuelChip();
}
function resetFuelStats() {
  if (!confirm("¿Borrar el promedio de consumo por historia? El saldo no cambia.")) return;
  saveSettings({ aiHist: {} });
  renderMain();
  updateFuelChip();
}

// ---- Dashboard ----
function fuelGauge(compact = false) {
  let st = fuelStats(),
    pct = st.pct == null ? 0 : Math.round(st.pct * 100),
    low = st.pct != null && (st.pct < 0.2 || (st.range != null && st.range < 3)),
    tiles = [
      ["Saldo estimado", st.f ? fmtUsd(st.left) : "—", st.f ? "de " + fmtUsd(st.f.balance) + " registrados" : "escribe tu saldo abajo"],
      [
        "Consumo promedio",
        st.n ? fmtTok(st.avgTok) + " tokens" : "—",
        st.n ? "por historia" + (st.avgUsd != null ? " ≈ " + fmtUsd(st.avgUsd) : "") + " · " + st.n + " historia" + (st.n === 1 ? "" : "s") : "usa la IA en una historia para medirlo",
      ],
      ["Autonomía", st.range != null ? "≈ " + st.range + " historia" + (st.range === 1 ? "" : "s") : "—", st.range != null ? "con el modelo actual" : rangeHint(st)],
      ["Historia actual", st.cur ? fmtTok(st.cur.in + st.cur.out) + " tokens" : "0 tokens", st.cur ? st.cur.calls + " consulta" + (st.cur.calls === 1 ? "" : "s") + " a la IA" + (st.cur.usd ? " ≈ " + fmtUsd(st.cur.usd) : "") : "sin uso de IA todavía"],
    ];
  if (compact && !st.f && !st.n) return "";
  return `<div class="fuel${low ? " low" : ""}"><div class="fuel-bar" title="Saldo restante"><span style="width:${pct}%"></span></div><div class="fuel-tiles">${tiles
    .map(([a, b, c]) => `<div><small>${a}</small><b>${b}</b><small>${esc(c)}</small></div>`)
    .join("")}</div>${low ? `<p class="fuel-warn">Queda poco saldo. Recarga en ${link("https://platform.openai.com/settings/organization/billing/overview", "Billing")} y actualiza el saldo aquí.</p>` : ""}</div>`;
}
function rangeHint(st) {
  if (!st.f) return "falta el saldo";
  if (!st.n) return "falta medir una historia";
  return "faltan los precios del modelo";
}
function fuelPanel() {
  let s = settings(),
    pr = s.prices?.[s.model],
    f = s.fuel;
  return panel(
    "Saldo y rendimiento de la IA",
    `<p>Como el tablero de un auto: cuánto saldo queda, cuántos tokens gasta en promedio cada historia clínica y cuántas historias más alcanzan.</p>
    ${fuelGauge()}
    <h3>1. Saldo</h3>
    <label for="fuelBal">Saldo que muestra OpenAI, en dólares (${link("https://platform.openai.com/settings/organization/billing/overview", "verlo en Billing")})</label>
    <div class="row"><input id="fuelBal" class="grow" inputmode="decimal" placeholder="Por ejemplo 5" value="${f ? +f.balance.toFixed(2) : ""}"><button class="primary" onclick="setFuelBalance()">${f ? "Actualizar saldo" : "Guardar saldo"}</button></div>
    <p class="note">${f ? "Registrado el " + new Date(f.at).toLocaleDateString("es-MX") + ". " : ""}Cada vez que lo actualices con el saldo real, la app corrige su cálculo (OpenAI tarda unos minutos en descontar lo gastado). Si recargas crédito, escribe el saldo nuevo.</p>
    <h3>2. Precio del modelo ${s.model ? "<small>(" + esc(s.model) + ")</small>" : ""}</h3>
    ${
      s.model
        ? `<p class="note">Búscalo en ${link("https://openai.com/api/pricing/", "openai.com/api/pricing")}: dólares por 1 millón de tokens. Es opcional: si lo dejas vacío, la app aprende el costo cuando actualizas el saldo después de usar la IA.</p>
    <div class="row"><label class="grow">Entrada (input)<input id="priceIn" inputmode="decimal" placeholder="USD / 1M" value="${pr ? pr.in : ""}"></label><label class="grow">Salida (output)<input id="priceOut" inputmode="decimal" placeholder="USD / 1M" value="${pr ? pr.out : ""}"></label><button onclick="setFuelPrices()">Guardar precios</button></div>`
        : `<p class="note">Elige primero un modelo arriba.</p>`
    }
    ${f && (f.factor || 1) !== 1 ? `<p class="note">Ajuste por consumo real: ×${f.factor.toFixed(2)}.</p>` : ""}
    ${f?.rate && !pr ? `<p class="note">Costo aprendido: ${fmtUsd(f.rate * 1e6)} por millón de tokens.</p>` : ""}
    <p class="note">El caso ficticio no cuenta para el promedio, pero sí gasta saldo. <button class="mini" onclick="resetFuelStats()">Reiniciar promedio</button></p>`,
  );
}

// Header indicator: "IA ≈ 37 hist." (or the balance while there is no average yet).
function updateFuelChip() {
  let el = $("fuelChip");
  if (!el) return;
  let st = fuelStats();
  el.hidden = !st.f;
  if (!st.f) return;
  el.textContent = st.range != null ? "IA ≈ " + st.range + " hist." : "IA " + fmtUsd(st.left);
  el.classList.toggle("low", st.pct < 0.2 || (st.range != null && st.range < 3));
}

// The demo case is flagged so it does not distort the average.
const prevNewPatientFuel = newPatient;
newPatient = function (demo = false) {
  prevNewPatientFuel(demo);
  if (demo && patient()) {
    patient().demo = true;
    persist();
  }
};
