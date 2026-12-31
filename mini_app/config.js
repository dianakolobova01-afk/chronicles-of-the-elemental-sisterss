export const API_BASE = "https://chronicles-of-the-elemental-sisters.onrender.com";
export const BOT_USERNAME = "sisters_chronicle_bot";
export const DEV_ALLOW_BROWSER = false;

export const RULES = {
  monthMinXp: 150,
  levelStepXp: 200,
  customQuestsTarget: 5,
  eveningRitualXp: 5,
  baseQuestXp: 30,
  customQuestXp: { easy: 10, hard: 20 },
  skipRewardRatio: 0.5,
  maxKeyShardsFromChest: 6,
  maxVortexX15PerMonth: 8,
  maxVortexX2PerMonth: 4,
  weeklyPoolWeights: {
    xp: 0.45,
    chest: 0.30,
    skip_ticket: 0.15,
    vortex: 0.10,
  },
  chestPoolWeights: {
    xp: 0.42,
    day_bonus: 0.23,
    card_repick: 0.13,
    skip_or_boost: 0.14,
    key_shard: 0.08,
  },
  vortexWeights: {
    x1_5: 0.70,
    x2: 0.30,
  },
};

export const THEMES = {
  air: { id: "air", label: "Воздух", metal: "Латунь" },
  fire: { id: "fire", label: "Огонь", metal: "Золото" },
  forest: { id: "forest", label: "Лес", metal: "Мельхиор" },
  dark: { id: "dark", label: "Тьма", metal: "Серебро" },
};

export const ARCHETYPES = ["Искатель", "Мечтатель", "Творец", "Бунтарь"];

export const BASE_QUESTS = [
  {
    id: "base_storm_step",
    title: "Первый шаг в бурю",
    desc: "Выбрать 1 главную задачу месяца и сделать первый конкретный шаг.",
    xp: 30,
  },
  {
    id: "base_oath_word",
    title: "Клятва слова",
    desc: "Выполнить 3 обещания/дела подряд без переносов.",
    xp: 30,
  },
  {
    id: "base_sky_border",
    title: "Небесный рубеж",
    desc: "Устроить вечер без отвлечений и гаджетов.",
    xp: 30,
  },
];

export const ASSETS = {
  bgWinter: "./assets/factions/01_bg_winter.webp",
  keyArt: "./assets/keys/key_valkyrie_art.webp",
  keyCutout: "./assets/keys/01_key_valkyrie_cutout.webp",
  icons: {
    home: "./assets/icons/treasury_wind.svg",
    quests: "./assets/icons/quest_wind.svg",
    cards: "./assets/icons/shop_wind.svg",
    profile: "./assets/icons/profile_wind.svg",
  },
  sigrid: {
    idle: "./assets/characters/01_sigrid/idle.webp",
    happy: "./assets/characters/01_sigrid/happy.webp",
    proud: "./assets/characters/01_sigrid/proud.webp",
    smirk: "./assets/characters/01_sigrid/smirk.webp",
    angry: "./assets/characters/01_sigrid/angry.webp",
  },
  placeholders: {
    winter_air: "./assets/characters/placeholder/soon_winter_air.webp",
    spring_forest: "./assets/characters/placeholder/soon_spring_forest.webp",
    summer_forest: "./assets/characters/placeholder/soon_summer_forest.webp",
    autumn_dark: "./assets/characters/placeholder/soon_autumn_dark.webp",
  },
  rewards: {
    xp: "./assets/rewards/01_sigrid_reward_xp.webp",
    card: "./assets/rewards/01_sigrid_reward_card.webp",
    chest: "./assets/rewards/01_sigrid_reward_chest.webp",
    key: "./assets/rewards/01_sigrid_reward_key.webp",
    ticket: "./assets/rewards/01_sigrid_reward_ticket.webp",
    whirl: "./assets/rewards/01_sigrid_reward_whirl.webp",
    back: "./assets/rewards/01_sigrid_reward_back_default.webp",
  },
  cards: [
    { id: 1, title: "Сигрид", locked: true, front: "./assets/cards/01_card_sigrid.webp", back: "./assets/cards/01_card_back_sigrid.webp" },
    { id: 2, title: "Хроника II", locked: true, front: null, back: "./assets/cards/02_card_back_locked.webp" },
    { id: 3, title: "Хроника III", locked: true, front: null, back: "./assets/cards/03_card_back_locked.webp" },
    { id: 4, title: "Хроника IV", locked: true, front: null, back: "./assets/cards/04_card_back_locked.webp" },
    { id: 5, title: "Хроника V", locked: true, front: null, back: "./assets/cards/05_card_back_locked.webp" },
    { id: 6, title: "Хроника VI", locked: true, front: null, back: "./assets/cards/06_card_back_locked.webp" },
    { id: 7, title: "Хроника VII", locked: true, front: null, back: "./assets/cards/07_card_back_locked.webp" },
    { id: 8, title: "Хроника VIII", locked: true, front: null, back: "./assets/cards/08_card_back_locked.webp" },
    { id: 9, title: "Хроника IX", locked: true, front: null, back: "./assets/cards/09_card_back_locked.webp" },
    { id: 10, title: "Хроника X", locked: true, front: null, back: "./assets/cards/10_card_back_locked.webp" },
    { id: 11, title: "Хроника XI", locked: true, front: null, back: "./assets/cards/11_card_back_locked.webp" },
    { id: 12, title: "Хроника XII", locked: true, front: null, back: "./assets/cards/12_card_back_locked.webp" },
  ],
};
