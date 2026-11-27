(() => {
  const game = document.getElementById("game");
  const rulesDialog = document.getElementById("rules-dialog");
  const storageKey = "heckmeck.tutorial.preference.v2";
  const number = new Intl.NumberFormat("fa-IR");
  const facePips = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9]];
  const worm = '<img class="tutorial-worm" src="worm-mascot.png" alt="" width="15" height="15">';
  let autoHandled = false;
  let stepIndex = 0;
  let replaying = false;

  const dialog = document.createElement("dialog");
  dialog.id = "game-tutorial";
  dialog.className = "tutorial-dialog";
  dialog.setAttribute("aria-labelledby", "tutorial-title");
  dialog.innerHTML = `
    <div class="tutorial-shell">
      <header class="tutorial-header">
        <div class="tutorial-header-line">
          <h2 id="tutorial-title">آموزش بازی</h2>
          <button class="quiet-button tutorial-skip" type="button" data-tutorial-action="skip">رد کردن آموزش</button>
        </div>
        <div class="tutorial-progress">
          <span id="tutorial-step-count"></span>
          <div class="tutorial-progress-track" aria-hidden="true"></div>
        </div>
        <label class="tutorial-auto-option">
          <input type="checkbox">
          <span>دیگه خودکار باز نشه</span>
        </label>
      </header>
      <div class="tutorial-scroll">
        <article class="tutorial-step" aria-labelledby="tutorial-step-title">
          <h3 id="tutorial-step-title" tabindex="-1" aria-describedby="tutorial-step-count tutorial-step-description"></h3>
          <p id="tutorial-step-description"></p>
          <div class="tutorial-preview"></div>
        </article>
      </div>
      <footer class="tutorial-footer">
        <button class="b primary tutorial-next" type="button" data-tutorial-action="next"></button>
        <button class="b secondary tutorial-back" type="button" data-tutorial-action="back">قدم قبل</button>
      </footer>
    </div>`;
  game.append(dialog);

  const counter = dialog.querySelector("#tutorial-step-count");
  const progressTrack = dialog.querySelector(".tutorial-progress-track");
  const scrollArea = dialog.querySelector(".tutorial-scroll");
  const heading = dialog.querySelector("#tutorial-step-title");
  const description = dialog.querySelector("#tutorial-step-description");
  const preview = dialog.querySelector(".tutorial-preview");
  const next = dialog.querySelector(".tutorial-next");
  const back = dialog.querySelector(".tutorial-back");
  const optOutLabel = dialog.querySelector(".tutorial-auto-option");
  const optOut = optOutLabel.querySelector("input");

  function die(face) {
    const pips = face === 6 ? worm : facePips[face].map(pip =>
      `<i style="--tutorial-pip-row:${Math.ceil(pip / 3)};--tutorial-pip-column:${(pip - 1) % 3 + 1}"></i>`
    ).join("");
    return `<span class="tutorial-die" aria-hidden="true">${pips}</span>`;
  }

  function group(face, count, actionLabel) {
    const dice = die(face).repeat(count);
    if (actionLabel) {
      return `<button class="tutorial-group tutorial-target" type="button" data-tutorial-action="next" aria-label="${actionLabel}">${dice}</button>`;
    }
    return `<span class="tutorial-group tutorial-muted-dice" aria-hidden="true">${dice}</span>`;
  }

  const slots = count => '<span class="tutorial-slot" aria-hidden="true"></span>'.repeat(count);
  const kept = (dice, value) => `<div class="tutorial-kept" aria-hidden="true"><span>مجموع تاس‌ها <strong>${value}</strong></span><span class="tutorial-kept-dice">${dice}</span></div>`;
  const sampleStone = `<button class="tutorial-take tutorial-target" type="button" data-tutorial-action="next" aria-label="برداشتن سنگ ۲۵ با دو کرم در تمرین">
      <span class="tutorial-stone" aria-hidden="true"><b>25</b><span>${worm.repeat(2)}</span></span>
      <span><b>برداشتن سنگ ۲۵</b><small>از منقل · ۲ کرم</small></span>
    </button>`;

  const steps = [
    {
      step: 1,
      title: "با هشت تاس شروع کن",
      text: "هر نوبت با ۸ تاس شروع می‌شه. الان یه نوبت رو تمرین می‌کنی و بعد می‌ری سراغ بازی اصلی.",
      graphic: `<div class="tutorial-dice-tray">${slots(8)}</div>`,
      action: "پرتاب تمرینی"
    },
    {
      step: 2,
      title: "یک گروه تاس بردار",
      text: "بعد از هر پرتاب، یک گروه از تاس‌های هم‌شکل رو بردار. اینجا گروه روشن رو بزن تا هر سه تاس ۵ کنار برن.",
      graphic: `<div class="tutorial-dice-tray">${group(5, 3, "انتخاب گروه سه تاس ۵")}${group(6, 2)}${group(4, 1)}${group(3, 1)}${group(2, 1)}</div>`
    },
    {
      step: 3,
      title: "فقط تاس‌های باقی‌مونده رو بریز",
      text: "سه تاس ۵ به مجموع تاس‌هات ۱۵ اضافه کردن. پنج تاس دیگه رو بریز. تا آخر همین نوبت دیگه نمی‌تونی گروه ۵ها رو برداری.",
      graphic: `${kept(die(5).repeat(3), "۱۵")}<div class="tutorial-dice-tray">${slots(5)}</div>`,
      action: "پرتاب دوبارهٔ تمرینی"
    },
    {
      step: 3,
      title: "این بار گروه کرم‌ها رو بردار",
      text: "برای گرفتن سنگ باید دست‌کم یک تاس کرم کنار گذاشته باشی. هر تاس کرم ۵ تا به مجموع تاس‌ها اضافه می‌کنه. دو تاس کرم رو انتخاب کن تا مجموعت بشه ۲۵.",
      graphic: `${kept(die(5).repeat(3), "۱۵")}<div class="tutorial-dice-tray">${group(6, 2, "انتخاب گروه دو تاس کرم")}${group(4, 1)}${group(3, 1)}${group(2, 1)}</div>`
    },
    {
      step: 4,
      title: "سنگی که روشن شده رو بردار",
      text: "مجموع تاس‌هات ۲۵ شده و تاس کرم هم داری، پس سنگ ۲۵ بهت می‌رسه. در بازی روی سنگ روشن بزن. روی موبایل، اون رو کنار دکمهٔ پرتاب می‌بینی.",
      graphic: kept(die(5).repeat(3) + die(6).repeat(2), "۲۵") + sampleStone +
        '<p class="tutorial-note">اگه شمارهٔ دقیق روی سنگ بالای دستهٔ حریف باشه، همون سنگ بهت می‌رسه. اگه سنگ هم‌عدد در دسترس نباشه، نزدیک‌ترین سنگ با عدد کمتر روی منقل روشن می‌شه.</p>'
    },
    {
      step: 5,
      title: "کرم‌های روی سنگ‌ها رو بشمار",
      text: "سنگ ۲۵ بهت ۲ کرم داد. وقتی دیگه سنگی روی منقل نمونه، کسی می‌بره که کرم‌های بیشتری جمع کرده باشه.",
      graphic: `<div class="tutorial-tip"><strong>اگه سنگ رو برنداری چی؟</strong><p>می‌تونی با تاس‌های باقی‌مونده ادامه بدی. اگه همهٔ وجه‌های پرتاب بعدی قبلاً برداشته شده باشن، نوبتت می‌سوزه و سنگ بالای دسته‌ات رو پس می‌دی، اگه سنگی داشته باشی.</p></div>`,
      action: "رفتن به میز بازی"
    }
  ];

  function showStep(index) {
    stepIndex = index;
    const { step, title, text, graphic, action } = steps[index];
    counter.textContent = `قدم ${number.format(step)} از ۵`;
    progressTrack.innerHTML = Array.from({ length: 5 }, (_, i) => `<i${i < step ? ' class="tutorial-progress-on"' : ""}></i>`).join("");
    heading.textContent = title;
    description.textContent = text;
    preview.innerHTML = graphic;
    next.textContent = action ?? "";
    next.hidden = !action;
    back.hidden = index === 0;
    scrollArea.scrollTop = 0;
    if (dialog.open) heading.focus({ preventScroll: true });
  }

  function openTutorial(replay) {
    if (dialog.open || game.hidden) return;
    replaying = replay;
    optOut.checked = false;
    optOutLabel.hidden = replay;
    showStep(0);
    if (rulesDialog.open) rulesDialog.close();
    dialog.showModal();
    if (!replay) autoHandled = true;
    heading.focus({ preventScroll: true });
  }

  function exitTutorial(completed = false) {
    if (!dialog.open) return;
    if (completed || (!replaying && optOut.checked)) {
      autoHandled = true;
      try {
        localStorage.setItem(storageKey, completed ? "completed" : "opt-out");
      } catch {
        // This visit still works when the browser blocks storage.
      }
    }
    dialog.close();
  }

  dialog.addEventListener("click", event => {
    if (!dialog.open) return;
    const action = event.target.closest("[data-tutorial-action]")?.dataset.tutorialAction;
    if (action === "skip") exitTutorial();
    else if (action === "next" && stepIndex === steps.length - 1) exitTutorial(true);
    else if (action === "next") showStep(stepIndex + 1);
    else if (action === "back") showStep(stepIndex - 1);
  });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    exitTutorial();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open || game.hidden) return;
    const roll = document.getElementById("roll");
    const target = !replaying && !roll.disabled && !roll.hidden ? roll : document.getElementById("game-rules");
    target.focus({ preventScroll: true });
  });

  document.addEventListener("heckmeck:game-start", () => {
    if (autoHandled) return;
    try {
      const preference = localStorage.getItem(storageKey);
      if (preference === "completed" || preference === "opt-out") return;
    } catch {
      // Browsers with storage restrictions can still open the tutorial.
    }
    openTutorial(false);
  });
  document.addEventListener("click", event => {
    if (event.target.closest("#replay-tutorial")) openTutorial(true);
  });
})();
