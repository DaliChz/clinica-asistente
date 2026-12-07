// Tablet edition · start-up: load saved records, then draw the app; register the offline service worker.
"use strict";

(async () => {
  applyUiPrefs();
  await loadStored();
  render();
  updateBackupBadge();
  updateFuelChip();
  if ("serviceWorker" in navigator && isSecureContext)
    navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker:", e));
})();
