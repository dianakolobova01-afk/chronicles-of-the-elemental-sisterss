import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from app.config import DB_PATH


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    migration_file = Path(__file__).resolve().parent.parent / "migrations" / "001_init.sql"
    sql = migration_file.read_text(encoding="utf-8")
    with get_conn() as conn:
        conn.executescript(sql)
        cur = conn.execute("SELECT version FROM schema_migrations WHERE version = 1").fetchone()
        if not cur:
            conn.execute(
                "INSERT INTO schema_migrations (version, applied_at) VALUES (1, ?)",
                (datetime.now(timezone.utc).isoformat(),),
            )
        conn.commit()
