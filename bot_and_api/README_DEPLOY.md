# Деплой bot_and_api на Render

1. Загрузи папку `bot_and_api/` в репозиторий.
2. Build Command: `pip install -r requirements.txt`
3. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Переменные окружения:
   - `BOT_TOKEN` — токен бота из BotFather
   - `CORS_ORIGINS` — URL твоего Mini App (например, `https://username.github.io`)
   - `DB_PATH` — путь к БД (для продакшена лучше подключить внешний Postgres/постоянное хранилище)
