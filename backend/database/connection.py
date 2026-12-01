import os
from urllib.parse import urlparse

import psycopg2
from dotenv import load_dotenv

load_dotenv()


def get_db_connection():
    """Connect using DATABASE_URL (Render) or the individual DB_* variables (local)."""
    database_url = os.getenv("DATABASE_URL")

    if database_url:
        # Render PostgreSQL requires SSL for external connections.
        return psycopg2.connect(
            database_url,
            sslmode=os.getenv("DB_SSLMODE", "require"),
            client_encoding="UTF8",
        )

    required = ("DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD")
    missing = [name for name in required if not os.getenv(name)]
    if missing:
        raise RuntimeError("Missing database configuration: " + ", ".join(missing))

    return psycopg2.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        client_encoding="UTF8",
    )
