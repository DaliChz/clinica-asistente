# Clínica / Asistente · tablet edition (v11)

Academic clinical-history assistant (Spanish, Mexico), installable on an Android tablet as a web app (PWA).
Patient records are stored **only on the device** (IndexedDB); nothing in this repository contains patient data.

## Install on the tablet
1. Open the GitHub Pages URL in **Chrome** on the tablet.
2. Menu ⋮ → **Add to home screen / Install app**.
3. Open it from the home screen icon (full screen, works offline except AI and dictation).
4. ⚙ Configuración: paste the OpenAI API key, pick a model, set the backup password.

## How it is built
No build step, no dependencies: plain HTML/CSS/JS. Scripts are classic scripts sharing globals and **load order matters** (see `index.html`):

| Files | Content |
|---|---|
| `js/01`–`js/12` | v1–v10 code, split from the original single file without changes (each version extends the previous one by wrapping functions). |
| `js/20-identity.js` | Real identification fields, age from birth date, searchable patient list. |
| `js/21-storage.js` | Autosave to IndexedDB, encrypted backups (same format as v10) shared via Android share sheet. |
| `js/22-ai-openai.js` | OpenAI calls from the device (Responses API, Chat Completions fallback), automatic de-identification. |
| `js/23-tablet-ui.js` | Configuración page, layout toggles, dictation. |
| `js/24-ai-fuel.js` | AI fuel gauge: credit left, tokens per clinical history, histories left. |
| `js/25-print-form.js` | "PDF" button: fills the original 8-page form with everything recorded so far; overflow goes to an annex page. The blank form is loaded once on the device and is **not** in this repository. |
| `js/26-v12-record.js` | v12 record changes: life stage from age, tap/automatic terminology, smoking and alcohol calculators, housing and pets as on the form, quick vaccine check-boxes, field suggestions. |
| `js/27-ai-assist.js` | v12 AI help: extract PEPA/ALICIA, timeline, medications and past illnesses (always reviewed before applying), running clinical orientation, clinical chat, final write-up. |
| `js/28-design.js` + `css/design.css` | Layout: tabs in the order of the paper form with steps inside each tab, patient in the header, assistance panel docked on the right (only closes with its ✕ or the Asistente button), jump chips and foldable panels, field guides that fold once answered, indigo palette. Presentation only. |
| `js/29-chat-edit.js` | The clinical chat (page and assistance-panel tab) applies changes you ask for to the record (known fields only, never identifiers) and offers «Deshacer». |
| `vendor/pdf-lib.min.js` | [pdf-lib](https://pdf-lib.js.org) 1.17.1 (MIT, see `vendor/pdf-lib.LICENSE.md`), loaded only when generating a PDF. |
| `js/30-boot.js` | Start-up and service worker registration. |
| `sw.js` | Offline cache (network first). Add new files to `FILES`. |

## Update
Edit, test locally (`python -m http.server` in this folder, open `http://127.0.0.1:8000`), then `git push`. The tablet picks up the new version the next time the app is opened with internet.
