import { API_BASE, ASSETS, BASE_QUESTS, BOT_USERNAME, DEV_ALLOW_BROWSER, RULES, THEMES } from "./config.js";
import { adaptGender, DIALOGUE } from "./dialogue.js";
import { migrateState } from "./migrations.js";

const STORAGE_KEY = "chronicles_state_v1";
const tg = window.Telegram?.WebApp;
const tgUser = tg?.initDataUnsafe?.user || null;
const initData = tg?.initData || "";

function isTelegramEnvironment() {
  if (DEV_ALLOW_BROWSER) return true;
  return Boolean(tg && (initData.length > 0 || tgUser));
}

function enforceTelegramGate() {
  const gate = document.getElementById("tg-gate");
  const stage = document.getElementById("phone-stage");
  document.getElementById("tg-bot-link").href = `https://t.me/${BOT_USERNAME}`;
  if (!isTelegramEnvironment()) {
    gate.classList.add("is-visible");
    stage.style.display = "none";
    return false;
  }
  tg?.ready();
  tg?.expand();
  tg?.requestFullscreen?.();
  return true;
}

function normalizeApiError(payload, fallbackCode = "API_ERROR") {
  if (payload && payload.error && payload.error.code) return payload.error;
  return { code: fallbackCode, message: payload?.detail || "Ошибка запроса", details: {} };
}

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return migrateState(raw, tgUser);
  } catch {
    return migrateState(null, tgUser);
  }
}

let state = loadState();
let pendingDuplicateShard = false;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function say(text, mood = state.profile.mood) {
  state.profile.mood = mood;
  document.getElementById("sigrid-avatar").src = ASSETS.sigrid[mood] || ASSETS.sigrid.idle;
  document.querySelectorAll("#mood-switcher button").forEach((b) => b.classList.toggle("is-active", b.dataset.mood === mood));
  document.getElementById("sigrid-dialogue").textContent = adaptGender(text, state.profile.gender);
  saveState();
}

function applyTheme(themeKey) {
  const key = THEMES[themeKey] ? themeKey : "air";
  state.profile.theme = key;
  document.documentElement.dataset.theme = key;
  document.getElementById("theme-sub").textContent = `${THEMES[key].label} · ${THEMES[key].metal}`;
  document.querySelectorAll(".theme-chip").forEach((b) => b.classList.toggle("is-active", b.dataset.theme === key));
  if (tg) {
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg-app").trim();
    tg.setHeaderColor?.(bg);
    tg.setBackgroundColor?.(bg);
  }
  saveState();
}

function pickWeighted(weights) {
  const r = Math.random();
  let acc = 0;
  for (const [key, w] of Object.entries(weights)) {
    acc += w;
    if (r <= acc) return key;
  }
  return Object.keys(weights)[0];
}

function openReveal({ title, badge, img, text, isDupShard = false }) {
  pendingDuplicateShard = isDupShard;
  document.getElementById("reveal-title").textContent = title;
  document.getElementById("reveal-badge").textContent = badge;
  document.getElementById("reveal-img").src = img || ASSETS.rewards.back;
  document.getElementById("reveal-text").textContent = adaptGender(text, state.profile.gender);
  document.getElementById("shard-convert-actions").style.display = isDupShard ? "flex" : "none";
  document.getElementById("reveal-modal").classList.add("is-open");
}

function grantXp(amount) {
  const prevLevel = Math.floor(state.progress.xp / RULES.levelStepXp);
  state.progress.xp += Math.max(0, Math.round(amount));
  const nextLevel = Math.floor(state.progress.xp / RULES.levelStepXp);
  if (nextLevel > prevLevel) {
    const idx = Math.floor(Math.random() * DIALOGUE.levelUp.length);
    say(DIALOGUE.levelUp[idx], "proud");
  }
}

function renderAll() {
  const p = state.profile;
  const pr = state.progress;

  document.getElementById("player-name").textContent = p.name;
  document.getElementById("player-tags").textContent = `${p.archetype} · ${p.gender}`;
  document.getElementById("quote-line").textContent = `«${DIALOGUE.quotesOfDay[0]}»`;

  document.getElementById("stat-xp").textContent = pr.xp;
  document.getElementById("stat-level").textContent = Math.floor(pr.xp / RULES.levelStepXp);
  document.getElementById("stat-streak").textContent = pr.streak_days;
  document.getElementById("stat-month").textContent = `Месяц ${pr.active_month_id}`;
  document.getElementById("stat-threshold").textContent = `Порог ${RULES.monthMinXp} XP`;
  document.getElementById("reminder-time").value = p.reminder_time || "21:00";

  const keyImg = document.getElementById("key-cutout-img");
  keyImg.src = pr.key_unlocked ? ASSETS.keyArt : ASSETS.keyCutout;
  keyImg.style.filter = pr.key_unlocked
    ? "drop-shadow(0 0 10px var(--accent))"
    : `grayscale(${Math.max(0, 100 - pr.key_shards_from_chest * 16)}%)`;

  document.getElementById("key-status-text").textContent = pr.key_unlocked
    ? DIALOGUE.keyShards.fullBase
    : pr.key_shards_from_chest > 0
      ? DIALOGUE.keyShards.shardBase
      : DIALOGUE.locks.shardsShortage;

  document.getElementById("shards-dots").innerHTML = Array.from({ length: RULES.maxKeyShardsFromChest }, (_, i) => {
    const filled = i < pr.key_shards_from_chest;
    return `<span class="shard-dot ${filled ? "is-filled" : ""}">${i + 1}</span>`;
  }).join("");

  document.getElementById("base-quests-list").innerHTML = BASE_QUESTS.map((q) => {
    const done = pr.completed_base.includes(q.id);
    return `
      <div class="quest-item">
        <div class="quest-head"><span>${q.title}</span><span>+${q.xp} XP</span></div>
        <div class="panel-desc">${q.desc}</div>
        <div class="row-actions">
          <button type="button" class="accent-btn" data-base-done="${q.id}" ${done ? "disabled" : ""}>${done ? "Выполнено" : DIALOGUE.buttons.markStep}</button>
          <button type="button" class="ghost-btn" data-base-skip="${q.id}" ${done || pr.skip_tickets <= 0 ? "disabled" : ""}>Скип (${Math.round(q.xp * RULES.skipRewardRatio)} XP)</button>
        </div>
      </div>`;
  }).join("");

  const doneCustom = state.quests.custom.filter((c) => c.done).length;
  document.getElementById("custom-counter").textContent = `Выполнено: ${doneCustom} / ${RULES.customQuestsTarget}`;
  document.getElementById("custom-quests-list").innerHTML = state.quests.custom.map((c) => {
    const xp = RULES.customQuestXp[c.difficulty] || 10;
    return `<div class="quest-item"><div class="quest-head"><span>${c.title}</span><span>+${xp} XP</span></div><div class="row-actions"><button type="button" class="accent-btn" data-custom-done="${c.id}" ${c.done ? "disabled" : ""}>${c.done ? "Готово" : DIALOGUE.buttons.markStep}</button></div></div>`;
  }).join("");

  document.getElementById("resources-summary").textContent =
    `Билеты пропуска: ${pr.skip_tickets} · Бонусы дня: ${pr.day_bonuses} · Вихрь ×1.5: ${pr.vortex_x15_used}/${RULES.maxVortexX15PerMonth} · ×2: ${pr.vortex_x2_used}/${RULES.maxVortexX2PerMonth}`;

  document.getElementById("profile-summary").innerHTML = `
    <div class="panel-desc">Имя: ${p.name} · Пол: ${p.gender} · Архетип: ${p.archetype}</div>
    <div class="panel-desc">Отчётов вечера: ${state.rituals.evening_logs.length} · Недель: ${state.rituals.weekly_logs.length}</div>
  `;
  saveState();
}

function hydrateStaticAssets() {
  document.getElementById("topbar-key").src = ASSETS.keyCutout;
  document.getElementById("hero-bg").src = ASSETS.bgWinter;
  document.getElementById("icon-home").src = ASSETS.icons.home;
  document.getElementById("icon-quests").src = ASSETS.icons.quests;
  document.getElementById("icon-cards").src = ASSETS.icons.cards;
  document.getElementById("icon-profile").src = ASSETS.icons.profile;
  document.getElementById("seasons-strip").innerHTML = Object.values(ASSETS.placeholders).map((src) => `<img src="${src}" alt="Скоро" />`).join("");
  document.getElementById("cards-grid").innerHTML = ASSETS.cards.map((card) => {
    const img = card.locked ? card.back : (card.front || card.back);
    return `<div class="card-slot"><img src="${img}" alt="${card.title}" /><span>#${card.id}</span></div>`;
  }).join("");
}

function bindEvents() {
  document.querySelectorAll(".tab-item").forEach((btn) => btn.addEventListener("click", () => {
    const target = btn.dataset.target;
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("is-active", s.id === target));
    document.querySelectorAll(".tab-item").forEach((b) => b.classList.toggle("is-active", b === btn));
  }));

  document.querySelectorAll("#mood-switcher button").forEach((btn) => btn.addEventListener("click", () => {
    const m = btn.dataset.mood;
    say(DIALOGUE.moods[m][0], m);
  }));

  document.querySelectorAll(".theme-chip").forEach((btn) => btn.addEventListener("click", () => applyTheme(btn.dataset.theme)));

  document.getElementById("btn-save-evening").addEventListener("click", () => {
    const input = document.getElementById("evening-input");
    const text = input.value.trim();
    if (!text) return;
    state.rituals.evening_logs.push({ date: new Date().toISOString(), text });
    state.progress.streak_days += 1;
    grantXp(RULES.eveningRitualXp);
    input.value = "";
    say(`${DIALOGUE.locks.reportSaved} ${DIALOGUE.rituals.eveningBase}`, "happy");
    renderAll();
  });

  document.getElementById("btn-weekly-ritual").addEventListener("click", () => {
    const summary = `Базовых: ${state.progress.completed_base.length}/3, кастомных: ${state.quests.custom.filter((c) => c.done).length}`;
    state.rituals.weekly_logs.push({ date: new Date().toISOString(), summary });
    say(DIALOGUE.rituals.weeklyBase, "proud");
    renderAll();
  });

  document.getElementById("base-quests-list").addEventListener("click", (e) => {
    const doneId = e.target.dataset.baseDone;
    const skipId = e.target.dataset.baseSkip;
    if (doneId && !state.progress.completed_base.includes(doneId)) {
      state.progress.completed_base.push(doneId);
      grantXp(RULES.baseQuestXp);
      say(DIALOGUE.moods.happy[0], "happy");
      renderAll();
    }
    if (skipId && state.progress.skip_tickets > 0 && !state.progress.completed_base.includes(skipId)) {
      state.progress.skip_tickets -= 1;
      state.progress.completed_base.push(skipId);
      grantXp(Math.round(RULES.baseQuestXp * RULES.skipRewardRatio));
      say(DIALOGUE.skipTicket.base, "smirk");
      renderAll();
    }
  });

  document.getElementById("btn-add-custom").addEventListener("click", () => {
    const titleEl = document.getElementById("custom-title");
    const title = titleEl.value.trim();
    if (!title) return;
    state.quests.custom.push({ id: `c_${Date.now()}`, title, difficulty: document.getElementById("custom-diff").value, done: false });
    titleEl.value = "";
    renderAll();
  });

  document.getElementById("custom-quests-list").addEventListener("click", (e) => {
    const id = e.target.dataset.customDone;
    if (!id) return;
    const item = state.quests.custom.find((c) => c.id === id);
    if (item && !item.done) {
      item.done = true;
      grantXp(RULES.customQuestXp[item.difficulty] || 10);
      say(DIALOGUE.moods.happy[1], "happy");
      renderAll();
    }
  });

  document.getElementById("btn-roll-weekly").addEventListener("click", () => {
    const drop = pickWeighted(RULES.weeklyPoolWeights);
    const pr = state.progress;
    if (drop === "xp") {
      const val = Math.floor(Math.random() * 10) + 1;
      grantXp(val);
      openReveal({ ...DIALOGUE.revealTitles.xp, img: ASSETS.rewards.xp, text: `Получено ${val} XP.` });
    } else if (drop === "skip_ticket") {
      pr.skip_tickets += 1;
      openReveal({ ...DIALOGUE.revealTitles.skip_ticket, img: ASSETS.rewards.ticket, text: DIALOGUE.skipTicket.badge });
    } else if (drop === "vortex") {
      const multKey = pickWeighted(RULES.vortexWeights);
      if (multKey === "x2" && pr.vortex_x2_used < RULES.maxVortexX2PerMonth) {
        pr.vortex_x2_used += 1;
        openReveal({ ...DIALOGUE.revealTitles.vortex, img: ASSETS.rewards.whirl, text: DIALOGUE.vortex.x2_base });
      } else if (pr.vortex_x15_used < RULES.maxVortexX15PerMonth) {
        pr.vortex_x15_used += 1;
        openReveal({ ...DIALOGUE.revealTitles.vortex, img: ASSETS.rewards.whirl, text: DIALOGUE.vortex.x1_5_base });
      } else {
        grantXp(10);
        openReveal({ ...DIALOGUE.revealTitles.xp, img: ASSETS.rewards.xp, text: "Лимит вихрей исчерпан — начислено 10 XP." });
      }
    } else {
      const inner = pickWeighted(RULES.chestPoolWeights);
      if (inner === "key_shard") {
        if (pr.key_shards_from_chest < RULES.maxKeyShardsFromChest) {
          pr.key_shards_from_chest += 1;
          openReveal({ ...DIALOGUE.revealTitles.chest, img: ASSETS.rewards.key, text: DIALOGUE.keyShards.shardBase });
        } else {
          openReveal({ ...DIALOGUE.revealTitles.chest, img: ASSETS.rewards.key, text: DIALOGUE.keyShards.dupChoice, isDupShard: true });
        }
      } else if (inner === "day_bonus") {
        pr.day_bonuses += 1;
        openReveal({ ...DIALOGUE.revealTitles.chest, img: ASSETS.rewards.chest, text: "Выпал бонус дня." });
      } else if (inner === "skip_or_boost") {
        pr.skip_tickets += 1;
        openReveal({ ...DIALOGUE.revealTitles.chest, img: ASSETS.rewards.ticket, text: "Выпал билет-пропуск." });
      } else {
        const val = Math.floor(Math.random() * 16) + 5;
        grantXp(val);
        openReveal({ ...DIALOGUE.revealTitles.chest, img: ASSETS.rewards.xp, text: `В сундуке найдено ${val} XP.` });
      }
    }
    renderAll();
  });

  document.querySelectorAll("#shard-convert-actions button").forEach((btn) => btn.addEventListener("click", () => {
    const mode = btn.dataset.convert;
    if (mode === "xp") { grantXp(15); say(DIALOGUE.keyShards.dupToXp, "smirk"); }
    else if (mode === "bonus") { state.progress.day_bonuses += 1; say(DIALOGUE.keyShards.dupToBonus, "smirk"); }
    else { state.progress.skip_tickets += 1; say(DIALOGUE.keyShards.dupToTicket, "smirk"); }
    pendingDuplicateShard = false;
    document.getElementById("reveal-modal").classList.remove("is-open");
    renderAll();
  }));

  document.getElementById("btn-close-reveal").addEventListener("click", () => {
    if (pendingDuplicateShard) return;
    document.getElementById("reveal-modal").classList.remove("is-open");
  });

  document.getElementById("btn-claim-finale").addEventListener("click", () => {
    const pr = state.progress;
    if (!pr.is_last_day && !pr.month_completed) { say(DIALOGUE.locks.cardNotSummoned, "idle"); return; }
    if (pr.xp < RULES.monthMinXp && pr.is_last_week) {
      grantXp(RULES.monthMinXp - pr.xp);
      pr.insurance_applied = true;
      say(DIALOGUE.insurance150.base, "proud");
    }
    pr.card_unlocked = true;
    pr.key_unlocked = true;
    openReveal({ ...DIALOGUE.revealTitles.card, img: ASSETS.rewards.card, text: DIALOGUE.cardReveal[0] });
    renderAll();
  });

  document.getElementById("btn-next-month").addEventListener("click", () => {
    const pr = state.progress;
    if (!pr.month_completed) {
      const err = normalizeApiError({ error: { code: "MONTH_LOCKED", message: DIALOGUE.locks.monthSealed } });
      say(err.message, "idle");
      return;
    }
    if (pr.xp < RULES.monthMinXp) { say(DIALOGUE.locks.shardsShortage, "angry"); return; }
    pr.active_month_id += 1;
    pr.month_completed = false;
    pr.is_last_week = false;
    pr.is_last_day = false;
    pr.vortex_x15_used = 0;
    pr.vortex_x2_used = 0;
    pr.key_shards_from_chest = 0;
    pr.insurance_applied = false;
    say(DIALOGUE.moods.idle[0], "idle");
    renderAll();
  });

  document.getElementById("reminder-time").addEventListener("change", (e) => {
    state.profile.reminder_time = e.target.value;
    saveState();
  });

  const modal = document.getElementById("onboarding-modal");
  let selectedArch = state.profile.archetype;
  document.getElementById("btn-open-onboarding").addEventListener("click", () => {
    document.getElementById("input-name").value = state.profile.name;
    document.getElementById("input-gender").value = state.profile.gender;
    selectedArch = state.profile.archetype;
    document.querySelectorAll(".arch-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.arch === selectedArch));
    modal.classList.add("is-open");
  });
  document.getElementById("btn-close-onboarding").addEventListener("click", () => modal.classList.remove("is-open"));
  document.querySelectorAll(".arch-btn").forEach((btn) => btn.addEventListener("click", () => {
    selectedArch = btn.dataset.arch;
    document.querySelectorAll(".arch-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
  }));
  document.getElementById("onboarding-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state.profile.name = document.getElementById("input-name").value.trim() || "Путник";
    state.profile.gender = document.getElementById("input-gender").value;
    state.profile.archetype = selectedArch;
    state.profile.onboarding_done = true;
    modal.classList.remove("is-open");
    say(DIALOGUE.moods.idle[0], "idle");
    renderAll();
  });
}

async function pingHealth() {
  const banner = document.getElementById("status-banner");
  try {
    const res = await fetch(`${API_BASE}/health`, { headers: initData ? { "X-Telegram-Init-Data": initData } : {} });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      const err = normalizeApiError(errJson, `HTTP_${res.status}`);
      banner.textContent = `API (${err.code}): ${err.message}`;
      return;
    }
    const data = await res.json();
    if (typeof data.active_month_id === "number") state.progress.active_month_id = data.active_month_id;
    banner.textContent = "Связь с сервером активна";
    renderAll();
  } catch (e) {
    banner.textContent = `Локальный режим (${e.message})`;
  }
}

if (enforceTelegramGate()) {
  hydrateStaticAssets();
  applyTheme(state.profile.theme);
  say(DIALOGUE.moods[state.profile.mood]?.[0] || DIALOGUE.moods.idle[0], state.profile.mood);
  bindEvents();
  renderAll();
  if (!state.profile.onboarding_done) document.getElementById("btn-open-onboarding").click();
  pingHealth();
}
