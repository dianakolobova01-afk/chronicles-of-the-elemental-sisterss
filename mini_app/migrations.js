export const SCHEMA_VERSION = 1;

export function createDefaultState(tgUser) {
  return {
    schema_version: SCHEMA_VERSION,
    profile: {
      name: tgUser?.first_name || "Путник",
      gender: "не указан",
      archetype: "Искатель",
      theme: "air",
      mood: "idle",
      reminder_time: "21:00",
      tz_offset_minutes: new Date().getTimezoneOffset() * -1,
      onboarding_done: false,
    },
    progress: {
      active_month_id: 1,
      month_completed: false,
      is_last_week: false,
      is_last_day: false,
      xp: 0,
      streak_days: 0,
      skip_tickets: 0,
      day_bonuses: 0,
      key_shards_from_chest: 0,
      key_unlocked: false,
      card_unlocked: false,
      vortex_x15_used: 0,
      vortex_x2_used: 0,
      insurance_applied: false,
    },
    quests: {
      completed_base: [],
      custom: [],
    },
    rituals: {
      evening_logs: [],
      weekly_logs: [],
    },
    collection: {
      cards: [],
      relics: [],
      seen_reveals: [],
    },
  };
}

export function migrateState(rawState, tgUser) {
  const base = createDefaultState(tgUser);
  if (!rawState || typeof rawState !== "object") return base;

  const state = {
    ...base,
    ...rawState,
    profile: { ...base.profile, ...(rawState.profile || {}) },
    progress: { ...base.progress, ...(rawState.progress || {}) },
    quests: { ...base.quests, ...(rawState.quests || {}) },
    rituals: { ...base.rituals, ...(rawState.rituals || {}) },
    collection: { ...base.collection, ...(rawState.collection || {}) },
  };

  let ver = Number(rawState.schema_version || 0);
  if (ver < 1) {
    state.schema_version = 1;
    ver = 1;
  }
  return state;
}
