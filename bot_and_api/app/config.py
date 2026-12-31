import os

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "https://web.telegram.org").split(",")
    if origin.strip()
]
DB_PATH = os.getenv("DB_PATH", "./chronicles.db")

MONTH_MIN_XP = 150
LEVEL_STEP_XP = 200
MAX_KEY_SHARDS_FROM_CHEST = 6
MAX_VORTEX_X15_PER_MONTH = 8
MAX_VORTEX_X2_PER_MONTH = 4
SKIP_REWARD_RATIO = 0.5
