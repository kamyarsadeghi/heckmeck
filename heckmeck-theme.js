(() => {
  const key = "heckmeck.theme.preference";
  const root = document.documentElement;
  const browserColor = document.querySelector('meta[name="theme-color"]');
  const systemTheme = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const normalize = value => value === "light" || value === "dark" ? value : "auto";
  let preference = "auto";
  let themeOptions;

  try {
    preference = normalize(window.localStorage.getItem(key));
  } catch {
    // Theme changes stay available for this visit if storage is blocked.
  }

  function applyTheme() {
    const theme = preference === "auto" ? (systemTheme?.matches === false ? "light" : "dark") : preference;
    root.dataset.theme = theme;
    root.dataset.themePreference = preference;
    if (browserColor) browserColor.content = theme === "light" ? "#f5f1e7" : "#132821";
    if (themeOptions) themeOptions.value = preference;
  }

  function handleSystemChange() {
    if (preference === "auto") applyTheme();
  }

  applyTheme();
  if (systemTheme?.addEventListener) systemTheme.addEventListener("change", handleSystemChange);
  else systemTheme?.addListener?.(handleSystemChange);

  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    preference = normalize(event.newValue);
    applyTheme();
  });

  function mountSettings() {
    const dialog = document.createElement("dialog");
    dialog.id = "theme-dialog";
    dialog.className = "theme-dialog";
    dialog.setAttribute("aria-labelledby", "theme-title");
    dialog.innerHTML = `
      <form method="dialog">
        <div class="dialog-heading">
          <h2 id="theme-title">تم بازی</h2>
          <button type="submit" class="quiet-button">بستن</button>
        </div>
        <fieldset class="theme-options">
          <legend class="sr-only">انتخاب تم بازی</legend>
          <label class="theme-choice">
            <input type="radio" name="theme-preference" value="auto">
            <span>خودکار <small>مطابق تنظیمات دستگاه</small></span>
          </label>
          <label class="theme-choice">
            <input type="radio" name="theme-preference" value="light">
            <span>روشن</span>
          </label>
          <label class="theme-choice">
            <input type="radio" name="theme-preference" value="dark">
            <span>تیره</span>
          </label>
        </fieldset>
      </form>`;
    document.body.append(dialog);
    themeOptions = dialog.querySelector("form").elements.namedItem("theme-preference");
    themeOptions.value = preference;

    dialog.addEventListener("change", event => {
      if (event.target.name !== "theme-preference") return;
      preference = normalize(event.target.value);
      applyTheme();
      try {
        window.localStorage.setItem(key, preference);
      } catch {
        // The current page still uses the selected theme.
      }
    });

    document.addEventListener("click", event => {
      if (!event.target.closest("[data-theme-settings]") || dialog.open) return;
      dialog.showModal();
      dialog.querySelector("input:checked")?.focus({ preventScroll: true });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountSettings, { once: true });
  else mountSettings();
})();
