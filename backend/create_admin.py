"""Create or reset the administrator account interactively."""
import getpass

from werkzeug.security import generate_password_hash
from database.connection import get_db_connection


def main():
    username = input("Admin username: ").strip()
    if not username:
        raise SystemExit("Username cannot be empty.")

    password = getpass.getpass("Admin password (minimum 8 characters): ")
    confirmation = getpass.getpass("Confirm password: ")
    if len(password) < 8:
        raise SystemExit("Password must contain at least 8 characters.")
    if password != confirmation:
        raise SystemExit("Passwords do not match.")

    password_hash = generate_password_hash(password)
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO users (username, password_hash)
                VALUES (%s, %s)
                ON CONFLICT (username)
                DO UPDATE SET password_hash = EXCLUDED.password_hash
                """,
                (username, password_hash),
            )
        connection.commit()
        print(f"Administrator '{username}' is ready.")
    finally:
        connection.close()


if __name__ == "__main__":
    main()
