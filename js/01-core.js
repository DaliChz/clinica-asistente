// Utilities, source links.
// Classic script: shares globals with the other js/ files; load order matters (see index.html).
"use strict";
const $ = (id) => document.getElementById(id),
  esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]),
  norm = (x) =>
    String(x ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""),
  id = () => globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2),
  today = () => new Date().toLocaleDateString("en-CA");
const sources = {
  nom: "https://sidof.segob.gob.mx/notas/docFuente/5272787",
  stan: "https://stanfordmedicine25.stanford.edu/the25.html",
  video: "https://med.stanford.edu/stanfordmedicine25/videos",
  lung: "https://stanfordmedicine25.stanford.edu/the25/pulmonary.html",
  neuro: "https://www.msdmanuals.com/es/professional/trastornos-neurológicos/examen-neurológico/introducción-a-los-trastornos-neurológicos",
  cima: "https://cima.aemps.es/",
  med: "https://medlineplus.gov/spanish/druginformation.html",
  renal:
    "https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults",
  icd: "https://www.who.int/es/standards/classifications/classification-of-diseases",
  api: "https://developers.openai.com/api/docs/guides/your-data",
};
const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
