import os
import secrets
from datetime import timedelta
from functools import wraps

import psycopg2
from dotenv import load_dotenv
from flask import Flask, jsonify, redirect, request, send_from_directory, session
from psycopg2.extras import RealDictCursor
from werkzeug.security import check_password_hash

from database.connection import get_db_connection

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.abspath(
    os.getenv("FRONTEND_DIR", os.path.join(BASE_DIR, "..", "frontend"))
)
app = Flask(__name__)
secret_key = os.getenv("SECRET_KEY")
if not secret_key:
    secret_key = secrets.token_hex(32)
    app.logger.warning(
        "SECRET_KEY is not set. A temporary key is being used; set SECRET_KEY in .env."
    )
app.secret_key = secret_key
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.getenv("COOKIE_SECURE", "0") == "1",
    PERMANENT_SESSION_LIFETIME=timedelta(hours=8),
)

CATEGORIES = ("Campus", "Academic", "Events")
ADMIN_PAGES = {"dashboard.html", "form.html"}


def run_query(sql, params=(), fetch="all"):
    connection = get_db_connection()
    try:
        with connection.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute(sql, params)
            if fetch == "all":
                result = cursor.fetchall()
            elif fetch == "one":
                result = cursor.fetchone()
            else:
                result = cursor.rowcount
        connection.commit()
        return result
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def admin_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if "admin_id" not in session:
            return jsonify({"message": "Please login first"}), 401
        return function(*args, **kwargs)
    return wrapper


def read_announcement_data():
    body = request.get_json(silent=True) or {}
    title = str(body.get("title") or "").strip()
    content = str(body.get("content") or "").strip()
    category = str(body.get("category") or "Campus").strip()

    if not title or not content:
        return None, (jsonify({"message": "Title and content are required."}), 400)
    if len(title) > 200:
        return None, (jsonify({"message": "Title must be 200 characters or less."}), 400)
    if category not in CATEGORIES:
        return None, (jsonify({"message": "Please select a valid category."}), 400)
    return (title, content, category), None


@app.after_request
def add_response_headers(response):
    if request.path.startswith("/api/") or request.path.lstrip("/") in ADMIN_PAGES:
        response.headers["Cache-Control"] = "no-store"
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


@app.errorhandler(psycopg2.OperationalError)
def database_unavailable(error):
    app.logger.error("Database connection failed: %s", error)
    return jsonify({"message": "The database is not available. Check the database configuration and try again."}), 503


@app.errorhandler(psycopg2.Error)
def database_error(error):
    app.logger.error("Database error: %s", error)
    return jsonify({"message": "A database error occurred."}), 500


# Public API: all public pages read their content from PostgreSQL.
@app.get("/api/departments")
def get_departments():
    rows = run_query(
        "SELECT id, name, description FROM departments ORDER BY name"
    )
    return jsonify(rows)


@app.get("/api/announcements")
def get_announcements():
    limit = request.args.get("limit", type=int)
    sql = """
        SELECT id, title, content, category, created_at
        FROM announcements
        ORDER BY created_at DESC, id DESC
    """
    params = ()
    if limit is not None:
        if not 1 <= limit <= 100:
            return jsonify({"message": "Limit must be between 1 and 100."}), 400
        sql += " LIMIT %s"
        params = (limit,)
    return jsonify(run_query(sql, params))


@app.get("/api/announcements/<int:announcement_id>")
def get_announcement(announcement_id):
    row = run_query(
        """SELECT id, title, content, category, created_at
           FROM announcements WHERE id = %s""",
        (announcement_id,),
        fetch="one",
    )
    if row is None:
        return jsonify({"message": "Announcement not found."}), 404
    return jsonify(row)


# Authentication
@app.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip()
    password = data.get("password") or ""
    if not username or not password:
        return jsonify({"message": "Username and password are required."}), 400

    user = run_query(
        "SELECT id, password_hash FROM users WHERE username = %s",
        (username,),
        fetch="one",
    )
    if user and check_password_hash(user["password_hash"], password):
        session.clear()
        session["admin_id"] = user["id"]
        session.permanent = True
        return jsonify({"message": "Login successful."})
    return jsonify({"message": "Invalid username or password."}), 401


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"message": "Logged out successfully."})


@app.get("/api/me")
@admin_required
def current_admin():
    return jsonify({"authenticated": True})


# Protected CRUD routes
@app.post("/api/announcements")
@admin_required
def create_announcement():
    data, error = read_announcement_data()
    if error:
        return error
    row = run_query(
        """INSERT INTO announcements (title, content, category)
           VALUES (%s, %s, %s) RETURNING id""",
        data,
        fetch="one",
    )
    return jsonify({"message": "Announcement added successfully.", "id": row["id"]}), 201


@app.put("/api/announcements/<int:announcement_id>")
@admin_required
def update_announcement(announcement_id):
    data, error = read_announcement_data()
    if error:
        return error
    changed = run_query(
        """UPDATE announcements
           SET title = %s, content = %s, category = %s
           WHERE id = %s""",
        data + (announcement_id,),
        fetch="count",
    )
    if changed == 0:
        return jsonify({"message": "Announcement not found."}), 404
    return jsonify({"message": "Announcement updated successfully."})


@app.delete("/api/announcements/<int:announcement_id>")
@admin_required
def delete_announcement(announcement_id):
    changed = run_query(
        "DELETE FROM announcements WHERE id = %s",
        (announcement_id,),
        fetch="count",
    )
    if changed == 0:
        return jsonify({"message": "Announcement not found."}), 404
    return jsonify({"message": "Announcement deleted successfully."})


# Serve the frontend from Flask so relative URLs and session cookies use one origin.
@app.get("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/<path:filename>")
def frontend_files(filename):
    if filename in ADMIN_PAGES and "admin_id" not in session:
        return redirect("/login.html")
    return send_from_directory(FRONTEND_DIR, filename)


if __name__ == "__main__":
    app.run(
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "0") == "1",
    )
