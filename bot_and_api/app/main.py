from datetime import datetime, timezone
import random
from fastapi import FastAPI, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.config import (
    BOT_TOKEN,
    CORS_ORIGINS,
    LEVEL_STEP_XP,
    MAX_KEY_SHARDS_FROM_CHEST,
    MAX_VORTEX_X15_PER_MONTH,
    MAX_VORTEX_X2_PER_MONTH,
    MONTH_MIN_XP,
    SKIP_REWARD_RATIO,
)
from app.db import get_conn, init_db
from app.errors import api_error
from app.security import verify_init_data

app = FastAPI(title="Chronicles of the Elemental Sisters API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=32)
    gender: str = Field(default="не указан")
    archetype: str = Field(default="Искатель")
    theme: str = Field(default="air")
    reminder_time: str = Field(default="21:00")
    tz_offset_minutes: int = Field(default=180)


class QuestCompleteRequest(BaseModel):
    quest_type: str = Field(pattern="^(base|custom_easy|custom_hard)$")
    use_skip_ticket: bool = False


@app.on_event("startup")
def on_startup():
    init_db()


@app.get("/health")
def health():
    return {"ok": True, "active_month_id": 1, "service": "chronicles-api"}


def _auth_user(x_telegram_init_data: str | None):
    if not BOT_TOKEN:
        return {"id": 10001, "first_name": "DevPlayer"}
    user = verify_init_data(x_telegram_init_data or "", BOT_TOKEN)
    return user


def _get_or_create_player(telegram_id: int, first_name: str = "Путник"):
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM players WHERE telegram_id = ?", (telegram_id,)).fetchone()
        if not row:
            conn.execute(
                "INSERT INTO players (telegram_id, name, updated_at) VALUES (?, ?, ?)",
                (telegram_id, first_name, now),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM players WHERE telegram_id = ?", (telegram_id,)).fetchone()
        return dict(row)


@app.get("/api/state")
def get_state(x_telegram_init_data: str | None = Header(default=None)):
    user = _auth_user(x_telegram_init_data)
    if not user:
        return api_error("INVALID_INIT_DATA", "Требуется авторизация через Telegram.", 401)
    player = _get_or_create_player(int(user["id"]), user.get("first_name") or "Путник")
    player["level"] = player["xp"] // LEVEL_STEP_XP
    return {"ok": True, "state": player}


@app.post("/api/profile")
def update_profile(payload: ProfileUpdate, x_telegram_init_data: str | None = Header(default=None)):
    user = _auth_user(x_telegram_init_data)
    if not user:
        return api_error("INVALID_INIT_DATA", "Требуется авторизация через Telegram.", 401)
    tid = int(user["id"])
    _get_or_create_player(tid, user.get("first_name") or "Путник")
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """UPDATE players
               SET name=?, gender=?, archetype=?, theme=?, reminder_time=?, tz_offset_minutes=?, updated_at=?
               WHERE telegram_id=?""",
            (payload.name, payload.gender, payload.archetype, payload.theme, payload.reminder_time, payload.tz_offset_minutes, now, tid),
        )
        conn.commit()
    return {"ok": True}


@app.post("/api/ritual/evening")
def evening_ritual(x_telegram_init_data: str | None = Header(default=None)):
    user = _auth_user(x_telegram_init_data)
    if not user:
        return api_error("INVALID_INIT_DATA", "Требуется авторизация через Telegram.", 401)
    tid = int(user["id"])
    player = _get_or_create_player(tid, user.get("first_name") or "Путник")
    new_xp = player["xp"] + 5
    new_streak = player["streak_days"] + 1
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute("UPDATE players SET xp=?, streak_days=?, updated_at=? WHERE telegram_id=?", (new_xp, new_streak, now, tid))
        conn.commit()
    return {"ok": True, "xp": new_xp, "streak_days": new_streak, "level": new_xp // LEVEL_STEP_XP}


@app.post("/api/quests/complete")
def complete_quest(payload: QuestCompleteRequest, x_telegram_init_data: str | None = Header(default=None)):
    user = _auth_user(x_telegram_init_data)
    if not user:
        return api_error("INVALID_INIT_DATA", "Требуется авторизация через Telegram.", 401)
    tid = int(user["id"])
    player = _get_or_create_player(tid, user.get("first_name") or "Путник")

    base_map = {"base": 30, "custom_easy": 10, "custom_hard": 20}
    xp_gain = base_map[payload.quest_type]
    tickets = player["skip_tickets"]

    if payload.use_skip_ticket:
        if tickets <= 0:
            return api_error("NO_SKIP_TICKETS", "Нет билетов пропуска.", 400)
        tickets -= 1
        xp_gain = round(xp_gain * SKIP_REWARD_RATIO)

    new_xp = player["xp"] + xp_gain
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute("UPDATE players SET xp=?, skip_tickets=?, updated_at=? WHERE telegram_id=?", (new_xp, tickets, now, tid))
        conn.commit()
    return {"ok": True, "xp_gain": xp_gain, "xp": new_xp, "skip_tickets": tickets}


@app.post("/api/rewards/roll")
def roll_weekly_reward(x_telegram_init_data: str | None = Header(default=None)):
    user = _auth_user(x_telegram_init_data)
    if not user:
        return api_error("INVALID_INIT_DATA", "Требуется авторизация через Telegram.", 401)
    tid = int(user["id"])
    player = _get_or_create_player(tid, user.get("first_name") or "Путник")

    r = random.random()
    xp_delta = 0
    shards = player["key_shards_from_chest"]
    v15 = player["vortex_x15_used"]
    v2 = player["vortex_x2_used"]
    tickets = player["skip_tickets"]
    bonuses = player["day_bonuses"]
    reward_type = "xp"
    duplicate_shard = False

    if r < 0.45:
        xp_delta = random.randint(1, 10)
        reward_type = "xp"
    elif r < 0.75:
        reward_type = "chest"
        ir = random.random()
        if ir < 0.42:
            xp_delta = random.randint(5, 20)
        elif ir < 0.65:
            bonuses += 1
        elif ir < 0.79:
            tickets += 1
        elif ir < 0.92:
            bonuses += 1
        else:
            if shards < MAX_KEY_SHARDS_FROM_CHEST:
                shards += 1
            else:
                duplicate_shard = True
    elif r < 0.90:
        tickets += 1
        reward_type = "skip_ticket"
    else:
        reward_type = "vortex"
        if random.random() < 0.30 and v2 < MAX_VORTEX_X2_PER_MONTH:
            v2 += 1
        elif v15 < MAX_VORTEX_X15_PER_MONTH:
            v15 += 1
        else:
            xp_delta = 10

    new_xp = player["xp"] + xp_delta
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """UPDATE players
               SET xp=?, key_shards_from_chest=?, vortex_x15_used=?, vortex_x2_used=?, skip_tickets=?, day_bonuses=?, updated_at=?
               WHERE telegram_id=?""",
            (new_xp, shards, v15, v2, tickets, bonuses, now, tid),
        )
        conn.commit()
    return {
        "ok": True,
        "reward_type": reward_type,
        "xp_delta": xp_delta,
        "duplicate_shard": duplicate_shard,
        "state": {
            "xp": new_xp,
            "key_shards_from_chest": shards,
            "vortex_x15_used": v15,
            "vortex_x2_used": v2,
            "skip_tickets": tickets,
            "day_bonuses": bonuses,
        },
    }


@app.post("/api/month/next")
def next_month(x_telegram_init_data: str | None = Header(default=None)):
    user = _auth_user(x_telegram_init_data)
    if not user:
        return api_error("INVALID_INIT_DATA", "Требуется авторизация через Telegram.", 401)
    tid = int(user["id"])
    player = _get_or_create_player(tid, user.get("first_name") or "Путник")

    if not player["month_completed"]:
        return api_error("MONTH_LOCKED", "Переход в следующий месяц откроется после завершения текущего.", 409)

    xp = player["xp"]
    insurance_applied = bool(player["insurance_applied"])
    if player["is_last_week"] and xp < MONTH_MIN_XP:
        xp = MONTH_MIN_XP
        insurance_applied = True

    if xp < MONTH_MIN_XP:
        return api_error("XP_THRESHOLD_NOT_MET", "Не набрано 150 XP для перехода.", 409, {"xp": xp, "required": MONTH_MIN_XP})

    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """UPDATE players
               SET active_month_id = active_month_id + 1,
                   month_completed = 0,
                   is_last_week = 0,
                   is_last_day = 0,
                   xp = ?,
                   key_shards_from_chest = 0,
                   vortex_x15_used = 0,
                   vortex_x2_used = 0,
                   insurance_applied = ?,
                   updated_at = ?
               WHERE telegram_id = ?""",
            (xp, int(insurance_applied), now, tid),
        )
        conn.commit()
    return {"ok": True, "active_month_id": player["active_month_id"] + 1, "insurance_applied": insurance_applied}


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return api_error("INTERNAL_ERROR", "Внутренняя ошибка сервера.", 500)
