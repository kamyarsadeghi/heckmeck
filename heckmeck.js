const $ = id => document.getElementById(id);
const numberFormat = new Intl.NumberFormat("fa-IR");
const fa = number => numberFormat.format(number);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const timers = new Set();
const tileNumbers = Array.from({length: 16}, (_, i) => i + 21);
const worm = '<img class="worm" src="worm-mascot.png" alt="" width="26" height="19">';
const wormStamp = '<img class="card-art" src="worm-mascot.png" alt="" width="17" height="17">';
const pips = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9]];
const htmlEntities = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"};
const escapeHtml = value => value.replace(/[&<>"']/g, character => htmlEntities[character]);

let players, piles, grill, turned, turn, savedDice, rolledDice, gameOver, animating, solo;

const wormCount = tile => Math.floor((tile - 21) / 4) + 1;
const faceValue = face => face === 6 ? 5 : face;
const faceLabel = face => face === 6 ? "کرم" : fa(face);
const total = () => savedDice.reduce((sum, face) => sum + faceValue(face), 0);
const hasWorm = () => savedDice.includes(6);
const score = player => piles[player].reduce((sum, tile) => sum + wormCount(tile), 0);
const who = player => players[player].name;
const say = message => { $("msg").textContent = message; };

function faceMarkup(face) {
  if (face === 6) return worm;
  return '<span class="pips" aria-hidden="true">' + pips[face].map(position => {
    const row = Math.ceil(position / 3);
    const column = (position - 1) % 3 + 1;
    return `<i class="pip" style="--pip-row:${row};--pip-column:${column}"></i>`;
  }).join("") + '</span>';
}

function later(action, delay) {
  const timer = setTimeout(() => {
    timers.delete(timer);
    action();
  }, delay);
  timers.add(timer);
}

function cancelTimers() {
  timers.forEach(clearTimeout);
  timers.clear();
}

function claim() {
  if (gameOver || animating || rolledDice.length || !hasWorm()) return null;
  const sum = total();
  if (grill.has(sum)) return {tile: sum, from: -1};
  const opponent = piles.findIndex((pile, player) => player !== turn && pile.at(-1) === sum);
  if (opponent >= 0) return {tile: sum, from: opponent};
  const fallback = tileNumbers.findLast(tile => tile < sum && grill.has(tile));
  return fallback ? {tile: fallback, from: -1} : null;
}

function startGame(mode, names) {
  cancelTimers();
  solo = mode === "ai";
  players = solo ? [{name: "تو", ai: false}, {name: "کامپیوتر", ai: true}] : names.map(name => ({name, ai: false}));
  piles = players.map(() => []);
  grill = new Set(tileNumbers);
  turned = new Set();
  turn = 0;
  gameOver = false;
  animating = false;
  savedDice = [];
  rolledDice = [];
  $("bustNotices").replaceChildren();
  $("bustNotices").hidden = true;
  $("menu").hidden = true;
  $("menu").classList.remove("view-enter");
  if ($("game").hidden) $("game").classList.add("view-enter");
  $("game").hidden = false;
  $("again").hidden = true;
  $("again").onclick = () => startGame(mode, names);
  say("برای شروع، تاس‌ها رو بنداز.");
  render({nextTurn: true});
  $("game-title").focus({preventScroll: true});
  window.scrollTo({top: 0, behavior: "instant"});
  document.dispatchEvent(new Event("heckmeck:game-start"));
}

function cardMarkup(tile, from, claimable, available = true, motion = "") {
  const pile = from >= 0;
  const tag = claimable ? "button" : "span";
  const classes = ["tile", pile && "pile", claimable && "hit", !available && "gone", turned.has(tile) && "turned", motion].filter(Boolean).join(" ");
  const location = pile ? `روی دستهٔ ${escapeHtml(who(from))}` : "روی منقل";
  const count = wormCount(tile);
  const points = `${fa(count)} کرم`;
  const label = `سنگ ${fa(tile)} ${location}، ${points}`;
  const attributes = claimable ? ` type="button" data-card="${tile}" data-from="${from}" aria-label="برداشتن ${label}"` : "";
  const stamps = `<span class="tile-worms${count === 1 ? ' solo' : ''}" aria-hidden="true">${wormStamp.repeat(count)}</span>`;
  const description = available ? points : turned.has(tile) ? "از بازی خارج شده" : "برداشته شده";
  return `<${tag} class="${classes}"${attributes}><span class="tile-number">${tile}</span>` +
    (available ? stamps : "") +
    (claimable ? '<span class="claim-mark" aria-hidden="true">✓</span>' : `<span class="sr-only">، ${description}</span>`) +
    `</${tag}>`;
}

function renderMobileOffer(offer, animateOffer) {
  const preview = $("mobile-offer");
  preview.hidden = !offer;
  if (!offer) {
    preview.textContent = "";
    return;
  }

  const {tile, from} = offer;
  const source = from < 0 ? "از منقل" : `از دستهٔ ${escapeHtml(who(from))}`;
  const label = `برداشتن سنگ ${fa(tile)} ${source}، ${fa(wormCount(tile))} کرم`;
  preview.innerHTML = `<button class="offer-card${animateOffer ? ' offer-in' : ''}" type="button" data-card="${tile}" data-from="${from}" aria-label="${label}">` +
    `<span class="offer-stone" aria-hidden="true">${cardMarkup(tile, -1, false)}</span>` +
    `<span class="offer-copy"><strong>برداشتن سنگ</strong><small>${source}</small></span></button>`;
}

function scrollToPlayer(selector) {
  const stacks = $("stacks");
  if (stacks.scrollWidth <= stacks.clientWidth) return;
  const current = stacks.querySelector(selector);
  if (!current) return;
  const area = stacks.getBoundingClientRect();
  const card = current.getBoundingClientRect();
  const offset = card.left < area.left ? card.left - area.left - 3 : Math.max(0, card.right - area.right + 3);
  if (offset) stacks.scrollBy({left: offset, behavior: "instant"});
}

function revealOnMobile(element) {
  const dock = $("actions");
  if (getComputedStyle(dock).position !== "fixed" || document.querySelector("dialog[open]")) return;
  const rect = element.getBoundingClientRect();
  if (rect.top < 12 || rect.bottom > dock.getBoundingClientRect().top - 7) {
    window.scrollBy({top: rect.top - 12, behavior: "instant"});
  }
}

function render(effect = {}) {
  const human = !gameOver && !animating && !players[turn].ai;
  const offer = human && claim();
  const label = $("turnLabel");
  const turnText = gameOver ? "پایان بازی" : `نوبت ${who(turn)}`;
  if (label.textContent !== turnText) label.textContent = turnText;
  label.classList.toggle("turn-in", Boolean(effect.nextTurn));
  $("msg").classList.toggle("win-in", effect.winner !== undefined);
  $("msg").classList.toggle("turn-message-in", Boolean(effect.nextTurn && !effect.bust));
  $("tilesCount").textContent = `${fa(grill.size)} سنگ روی منقل`;
  $("diceCount").textContent = `${fa(8 - savedDice.length)} تاس باقی‌مانده`;
  $("diceCount").hidden = gameOver;

  $("tiles").innerHTML = tileNumbers.map(tile => {
    const claimable = offer && offer.from === -1 && offer.tile === tile;
    let motion = "";
    if (claimable && effect.picked) motion = "offer-in";
    if (effect.taken?.tile === tile && effect.taken.from < 0) motion = "just-lifted";
    if (effect.returned === tile) motion = "just-returned";
    if (effect.flipped === tile) motion = "just-turned";
    return cardMarkup(tile, -1, claimable, grill.has(tile), motion);
  }).join("");

  $("stacks").innerHTML = players.map((player, i) => {
    const pile = piles[i];
    const top = pile.at(-1);
    const current = !gameOver && turn === i;
    const claimable = offer && offer.from === i && offer.tile === top;
    const gained = effect.taken?.player === i;
    const lost = effect.taken?.from === i || effect.lost === i;
    const motion = gained ? "just-claimed" : claimable && effect.picked ? "offer-in" : "";
    const card = top ? cardMarkup(top, i, claimable, true, motion) : "";
    const classes = ["stack", current && "on", current && effect.nextTurn && "turn-in",
      gained && "score-up", lost && "score-down", effect.winner === i && "winner-in"].filter(Boolean).join(" ");
    return `<div class="${classes}"${current ? ' aria-current="true"' : ''}>` +
      `<div class="stack-profile"><span class="player-avatar avatar-${i % 3}" aria-hidden="true"></span>` +
      `<div class="player-info"><b><bdi>${escapeHtml(player.name)}</bdi></b><small>${fa(pile.length)} سنگ</small></div>` +
      `<span class="score">${fa(score(i))} ${worm}<span class="sr-only">کرم</span></span></div>${card}</div>`;
  }).join("");
  if (effect.winner !== undefined) scrollToPlayer(".winner-in");
  else if (effect.nextTurn) scrollToPlayer(".stack.on");

  const previouslyKept = savedDice.length - (effect.picked ?? 0);
  $("kept").innerHTML = savedDice.length ? savedDice.map((face, index) => {
    const attributes = index >= previouslyKept
      ? `class="die just-kept" style="--keep-delay:${(index - previouslyKept) * 21}ms"`
      : 'class="die"';
    return `<span ${attributes}><span class="sr-only">${faceLabel(face)}</span>${faceMarkup(face)}</span>`;
  }).join("") : gameOver ? "" : '<span class="kept-empty">هنوز تاسی کنار نذاشتی.</span>';

  $("rolled").classList.toggle("grouped", !animating && rolledDice.length > 0);
  if (!animating) {
    const counts = Array(7).fill(0);
    for (const face of rolledDice) counts[face]++;
    let groupIndex = 0;
    $("rolled").innerHTML = rolledDice.length ? counts.map((count, face) => {
      if (!count) return "";
      const used = savedDice.includes(face);
      const dice = `<span class="die${used ? ' used' : ''}" aria-hidden="true">${faceMarkup(face)}</span>`.repeat(count);
      const label = `${fa(count)} تاسِ ${faceLabel(face)}${used ? '، قبلاً انتخاب شده' : ''}`;
      const attributes = effect.settled
        ? `class="dice-group roll-arrival" style="--group-delay:${groupIndex++ * 19}ms"`
        : 'class="dice-group"';
      return `<button type="button" ${attributes} data-f="${face}" ` +
        `aria-label="${label}"${used || !human ? ' disabled' : ''}>${dice}</button>`;
    }).join("") : '<span class="slot" aria-hidden="true"></span>'.repeat(gameOver ? 0 : 8 - savedDice.length);
  }

  $("rollHint").textContent = animating ? "در حال پرتاب…" : rolledDice.length && human ? "یک گروه رو انتخاب کن" : "";
  $("sum").innerHTML = `<span>مجموع تاس‌ها <b>${fa(total())}</b></span><span class="sum-worm">${hasWorm() ? 'تاس کرم داری' : 'بدون تاس کرم'}</span>`;
  $("sum").classList.toggle("sum-in", Boolean(effect.picked));
  $("roll").disabled = !(human && !rolledDice.length && savedDice.length < 8);
  let rollLabel = savedDice.length ? "پرتاب دوباره" : "پرتاب تاس";
  if (players[turn].ai) rollLabel = "نوبت کامپیوتر";
  if (human && rolledDice.length) rollLabel = "یک گروه تاس رو انتخاب کن";
  if (animating) rollLabel = "در حال پرتاب…";
  $("roll").textContent = rollLabel;
  $("roll").hidden = gameOver;
  $("pass").hidden = !(human && !rolledDice.length && savedDice.length && !offer);
  $("claimBtn").hidden = !offer;
  if (offer) $("claimBtn").textContent = `برداشتن سنگ ${fa(offer.tile)}${offer.from >= 0 ? ' از حریف' : ''}`;
  $("actions").classList.toggle("has-offer", Boolean(offer));
  renderMobileOffer(offer, Boolean(effect.picked));
}

function rollDice(afterRoll) {
  if (gameOver || animating || rolledDice.length || savedDice.length === 8) return;
  const count = 8 - savedDice.length;
  const player = players[turn];
  const result = Array.from({length: count}, () => 1 + Math.floor(Math.random() * 6));
  const finish = () => {
    animating = false;
    rolledDice = result;
    if (rolledDice.every(face => savedDice.includes(face))) {
      fail("همهٔ وجه‌های این پرتاب رو قبلاً برداشته بودی.");
      if (!player.ai) focusTurn({preventScroll: true});
      return;
    }
    render({settled: true});
    if (player.ai) {
      afterRoll();
    } else {
      say("یک گروه رو انتخاب کن تا همهٔ تاس‌های هم‌وجهش کنار برن.");
      if (document.activeElement === document.body || document.activeElement === $("roll")) {
        $("rolled").querySelector("button:enabled")?.focus({preventScroll: true});
      }
    }
  };

  if (reducedMotion.matches) {
    finish();
    return;
  }
  animating = true;
  say("تاس‌ها دارن می‌چرخن…");
  render();
  $("rolled").innerHTML = result.map((_, i) =>
    `<span class="die tumbling" aria-hidden="true" style="--delay:${i * 18}ms;--drift:${i % 2 ? 13 : -13}px">${faceMarkup(i % 6 + 1)}</span>`
  ).join("");
  [100, 210, 325].forEach((delay, frame) => later(() => {
    $("rolled").querySelectorAll(".tumbling").forEach((die, i) => {
      die.innerHTML = faceMarkup((i * 3 + frame * 2 + i % 2 + 2) % 6 + 1);
    });
  }, delay));
  later(finish, 450 + (count - 1) * 18);
}

function pick(face) {
  if (animating || !rolledDice.includes(face) || savedDice.includes(face)) return;
  const matches = rolledDice.filter(rolled => rolled === face);
  savedDice.push(...matches);
  rolledDice = [];
  const offer = claim();
  if (savedDice.length === 8 && !offer) {
    fail("هر هشت تاس کنار رفته و سنگی برای برداشتن نداری.");
    return;
  }

  const selected = `${fa(matches.length)} تاسِ ${faceLabel(face)}`;
  const action = solo && !players[turn].ai ? `${selected} برداشتی.` : `${who(turn)} ${selected} برداشت.`;
  let next = "";
  if (!players[turn].ai) {
    if (offer) {
      next = ` می‌تونی سنگ ${fa(offer.tile)} رو ${offer.from >= 0 ? `از دستهٔ ${who(offer.from)}` : 'از منقل'} برداری` +
        (savedDice.length < 8 ? "، یا دوباره تاس بنداز." : ".");
    } else {
      next = hasWorm() ? " هنوز به سنگی نرسیدی. دوباره تاس بنداز." : " برای برداشتن سنگ باید دست‌کم یک کرم کنار بذاری.";
    }
  }
  say(action + next);
  render({picked: matches.length});
}

function take(tile, from) {
  const offer = claim();
  if (!offer || offer.tile !== tile || offer.from !== from) return false;
  if (from >= 0) piles[from].pop();
  else grill.delete(tile);
  piles[turn].push(tile);
  const place = from >= 0 ? `از ${who(from)}` : "از منقل";
  say(solo && !players[turn].ai ? `سنگ ${fa(tile)} رو ${place} گرفتی.` : `${who(turn)} سنگ ${fa(tile)} رو ${place} گرفت.`);
  endTurn({taken: {tile, from, player: turn}});
  return true;
}

function fail(reason) {
  const returned = piles[turn].pop();
  const effect = {bust: true};
  let outcome = "";
  if (returned !== undefined) {
    const highest = Math.max(...grill);
    grill.add(returned);
    effect.returned = returned;
    effect.lost = turn;
    outcome = ` سنگ ${fa(returned)} به منقل برگشت.`;
    if (highest > returned) {
      grill.delete(highest);
      turned.add(highest);
      effect.flipped = highest;
      outcome += ` سنگ ${fa(highest)} از بازی خارج شد.`;
    }
  }
  const notice = document.createElement("p");
  notice.className = "msg bust-in";
  notice.dataset.player = turn;
  notice.textContent = `نوبت ${who(turn)} سوخت. ${reason}${outcome}`;
  const notices = $("bustNotices");
  notices.hidden = false;
  notices.prepend(notice);
  endTurn(effect);
}

function showResults(scores, winner, tiebreak) {
  const dialog = $("results-dialog");
  const lostSolo = solo && players[winner].ai;
  dialog.classList.toggle("result-loss", lostSolo);
  $("result-title").textContent = lostSolo ? "یه دست دیگه، یه شانس تازه" : solo ? "بردی!" : `${who(winner)}، بردی!`;
  $("result-copy").textContent = lostSolo
    ? "این دست کامپیوتر برد. حالا که دستت اومده کی تاس بندازی و کی وایسی، یه بار دیگه امتحان کن."
    : "میز رو بردی! حالا ببین می‌تونی دست بعد هم همین‌قدر خوب بازی کنی.";
  const ranking = scores.map((_, player) => player).sort((a, b) =>
    Number(b === winner) - Number(a === winner) || scores[b] - scores[a]);
  $("result-scores").innerHTML = ranking.map(player => {
    const won = player === winner;
    return `<li${won ? ' class="result-leader"' : ''}><bdi>${escapeHtml(who(player))}</bdi>` +
      (won ? '<span class="result-winner-label">برنده</span>' : '') +
      `<strong>${fa(scores[player])} کرم</strong></li>`;
  }).join("");
  $("result-tiebreak").hidden = !tiebreak;
  $("result-tiebreak").textContent = tiebreak.trim();
  $("result-encouragement").hidden = solo;
  $("result-encouragement").textContent = "برای بقیهٔ میز هم بازی هنوز تموم نشده. دست بعد یه فرصت تازه‌ست که نتیجه رو عوض کنین.";
  dialog.showModal();
}

function endTurn(effect) {
  savedDice = [];
  rolledDice = [];
  if (!grill.size) {
    gameOver = true;
    const scores = players.map((_, player) => score(player));
    const topScore = Math.max(...scores);
    const tied = players.map((_, player) => player).filter(player => scores[player] === topScore);
    const winner = tied.reduce((best, player) => Math.max(...piles[player]) > Math.max(...piles[best]) ? player : best);
    const summary = players.map((player, i) => `${player.name} ${fa(scores[i])} کرم`).join("، ");
    const result = solo && !players[winner].ai ? "برنده شدی!" : `${who(winner)} برنده شد!`;
    const tiebreak = tied.length > 1 ? ` سنگ ${fa(Math.max(...piles[winner]))} نتیجهٔ مساوی رو مشخص کرد.` : "";
    say(`${result} ${summary}.${tiebreak}`);
    $("again").hidden = false;
    render({...effect, winner});
    revealOnMobile($("msg"));
    showResults(scores, winner, tiebreak);
    return;
  }

  turn = (turn + 1) % players.length;
  const notices = $("bustNotices");
  notices.querySelector(`[data-player="${turn}"]`)?.remove();
  notices.hidden = !notices.childElementCount;
  const nextTurn = `نوبت ${who(turn)}.`;
  say(effect.bust ? nextTurn : `${$("msg").textContent} ${nextTurn}`);
  render({...effect, nextTurn: true});
  if (players[turn].ai) later(playComputerTurn, 1000);
  else if (solo && document.activeElement === $("game-title")) focusTurn({preventScroll: true});
}

function playComputerTurn() {
  if (gameOver || !players[turn].ai) return;
  const player = turn;
  rollDice(() => later(() => {
    let bestFace;
    let bestValue = -1;
    for (const face of new Set(rolledDice)) {
      if (savedDice.includes(face)) continue;
      const count = rolledDice.filter(rolled => rolled === face).length;
      const value = count * faceValue(face) + (face === 6 ? 9 : 0);
      if (value > bestValue) {
        bestFace = face;
        bestValue = value;
      }
    }
    pick(bestFace);
    if (gameOver || turn !== player) return;
    const offer = claim();
    const remaining = 8 - savedDice.length;
    later(() => {
      if (offer && (wormCount(offer.tile) >= 2 || remaining <= 2)) take(offer.tile, offer.from);
      else playComputerTurn();
    }, 800);
  }, 700));
}

function focusTurn(options) {
  if (gameOver) $("again").focus(options);
  else if (!players[turn].ai) $("roll").focus(options);
  else $("game-title").focus({preventScroll: true});
}

$("roll").onclick = () => {
  if (players[turn].ai) return;
  rollDice();
  revealOnMobile($("rolled"));
};
$("result-restart").onclick = () => {
  $("results-dialog").close();
  $("again").click();
};
$("results-dialog").addEventListener("close", () => {
  if (gameOver && !$("game").hidden) $("again").focus({preventScroll: true});
});
$("pass").onclick = () => {
  if ($("pass").hidden) return;
  fail(hasWorm() ? "با این مجموع تاس‌ها سنگی بهت نمی‌رسه." : "هیچ تاسِ کرمی کنار نذاشتی.");
  revealOnMobile($("msg"));
  focusTurn({preventScroll: true});
};
$("claimBtn").onclick = () => {
  if ($("claimBtn").hidden) return;
  const offer = claim();
  if (offer && take(offer.tile, offer.from)) focusTurn({preventScroll: true});
};
$("game").addEventListener("click", event => {
  const stone = event.target.closest("button[data-card]");
  if (!stone || $("game").hidden || players[turn].ai) return;
  if (take(Number(stone.dataset.card), Number(stone.dataset.from))) {
    revealOnMobile($("msg"));
    focusTurn({preventScroll: true});
  }
});
$("rolled").onclick = event => {
  const button = event.target.closest("button[data-f]:enabled");
  if (!button) return;
  pick(Number(button.dataset.f));
  const offerPreview = $("mobile-offer");
  const claimButton = offerPreview.getClientRects().length ? offerPreview.querySelector("button") : $("claimBtn");
  if (claimButton && !claimButton.hidden && ($("roll").disabled || event.detail === 0)) claimButton.focus({preventScroll: true});
  else focusTurn({preventScroll: true});
};

$("m-ai").onclick = () => startGame("ai");
const setupDialog = $("local-setup");
const nameFields = $("name-fields");
for (const button of document.querySelectorAll("[data-n]")) {
  button.onclick = () => {
    const count = Number(button.dataset.n);
    $("setup-title").textContent = `بازی ${fa(count)} نفره`;
    nameFields.innerHTML = Array.from({length: count}, (_, i) =>
      `<label><span>بازیکن ${fa(i + 1)}</span><input type="text" dir="auto" maxlength="24" required${i ? '' : ' autofocus'}></label>`
    ).join("");
    setupDialog.showModal();
  };
}

$("setup-cancel").onclick = () => setupDialog.close();
nameFields.addEventListener("input", event => event.target.setCustomValidity(""));
$("setup-form").addEventListener("submit", event => {
  event.preventDefault();
  const fields = Array.from(nameFields.querySelectorAll("input"));
  const names = fields.map(field => field.value.trim());
  const empty = names.indexOf("");
  if (empty !== -1) {
    fields[empty].setCustomValidity("اسم این بازیکن رو وارد کن.");
    fields[empty].reportValidity();
    return;
  }
  setupDialog.close();
  startGame("local", names);
});

$("menuBtn").onclick = () => {
  cancelTimers();
  animating = false;
  $("game").hidden = true;
  $("game").classList.remove("view-enter");
  $("menu").hidden = false;
  $("menu").classList.add("view-enter");
  $("m-ai").focus({preventScroll: true});
  window.scrollTo({top: 0, behavior: "instant"});
};

$("dialog-rules-content").innerHTML = $("rules-content").innerHTML;
$("game-rules").onclick = () => $("rules-dialog").showModal();
