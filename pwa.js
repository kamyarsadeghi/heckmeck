(() => {
  if (!/^https?:$/.test(location.protocol)) return;

  // Load optional web fonts after the game has attached its controls.
  const fonts = document.createElement("link");
  fonts.rel = "stylesheet";
  fonts.href = "https://fonts.googleapis.com/css2?family=Lalezar&family=Vazirmatn:wght@400;500;600;700;800;900&display=swap";
  document.head.append(fonts);

  if (!window.isSecureContext) return;

  const button = document.getElementById("install-app");
  const dialog = document.getElementById("install-dialog");
  const status = document.getElementById("install-status");
  const standalone = matchMedia("(display-mode: standalone)");
  let installPrompt;
  let installed = false;

  function updateButton() {
    button.hidden = installed || standalone.matches || navigator.standalone === true;
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    updateButton();
  });

  window.addEventListener("appinstalled", () => {
    installed = true;
    installPrompt = null;
    updateButton();
  });
  standalone.addEventListener("change", updateButton);

  button.addEventListener("click", async () => {
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      try {
        const result = await prompt.prompt();
        if (result.outcome === "accepted") {
          installed = true;
          updateButton();
        }
        return;
      } catch {
        // Keep the manual browser instructions available if prompting fails.
      }
    }
    if (!installed && !dialog.open) dialog.showModal();
  });

  updateButton();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").then(() => navigator.serviceWorker.ready).then(() => {
      status.textContent = "بازی برای اجرا بدون اینترنت آماده‌ست.";
    }).catch(error => {
      console.warn("Could not prepare offline play.", error);
    });
  }
})();
