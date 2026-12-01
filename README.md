# University of Boumerdès — Dynamic Web Application

This project contains a small Flask + PostgreSQL university information website.
The frontend uses plain HTML, CSS and JavaScript. No frontend framework is required.

## Project structure

```text
university_cloud_project_fixed/
├── frontend/
│   ├── index.html
│   ├── departments.html
│   ├── announcements.html
│   ├── login.html
│   ├── dashboard.html
│   ├── form.html
│   ├── style.css
│   ├── app.js
│   └── img/
└── backend/
    ├── app.py
    ├── create_admin.py
    ├── requirements.txt
    ├── Procfile
    ├── .env.example
    └── database/
        ├── connection.py
        └── init.sql
```

## 1. Requirements

- Python 3.10 or newer
- PostgreSQL
- pip

## 2. Create the database

Create a PostgreSQL database named `university`, then run the SQL initialization file against it:

```bash
createdb university
psql -U postgres -d university -f backend/database/init.sql
```

If you use pgAdmin, create the database named `university`, open its Query Tool, and execute `backend/database/init.sql`.

The SQL file creates the tables and inserts fictional sample departments and announcements. It does not create an administrator with a hard-coded password.

## 3. Configure the backend

Open a terminal in the `backend` folder.

Windows PowerShell:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Linux / macOS:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and enter your PostgreSQL username and password. Replace `SECRET_KEY` with a long random value. Do not share or commit `.env`.

## 4. Create the administrator account

While the virtual environment is active and the terminal is still in `backend`:

```bash
python create_admin.py
```

Enter an administrator username and a password of at least 8 characters. The password is stored as a secure hash, not as plain text. Running this script again with the same username resets that account's password.

## 5. Start the application

From the `backend` folder:

```bash
python app.py
```

Open:

```text
http://127.0.0.1:5000/
```

Do not open the HTML files directly using `file://`. The pages must be served by Flask so the JavaScript can call `/api/...` and the browser can keep the administrator session cookie.

## 6. Dynamic features and API routes

| Feature | Request | Access |
|---|---|---|
| List departments | `GET /api/departments` | Public |
| List announcements | `GET /api/announcements` | Public |
| Latest announcements | `GET /api/announcements?limit=4` | Public |
| Get one announcement | `GET /api/announcements/<id>` | Public |
| Admin login | `POST /api/login` | Public |
| Check admin session | `GET /api/me` | Admin |
| Add announcement | `POST /api/announcements` | Admin |
| Edit announcement | `PUT /api/announcements/<id>` | Admin |
| Delete announcement | `DELETE /api/announcements/<id>` | Admin |
| Sign out | `POST /api/logout` | Session |

### How the dynamic pages work

- Home requests the latest four announcements and the first three departments from Flask.
- Announcements requests the full announcements list.
- Departments requests all department names and descriptions.
- Dashboard requests the announcements list and builds the table with JavaScript.
- Add/Edit submits JSON to the matching POST/PUT API route.
- Delete sends a DELETE request after confirmation.
- After a successful change, the dashboard reloads the list from the database.
- The login API creates a Flask session. The browser sends its session cookie with same-origin requests. Admin API routes reject requests without a valid session.

All user-provided announcement and department text is inserted with `textContent`, not `innerHTML`.

## 7. Test the dynamic behaviour

1. Start Flask and open the website.
2. Confirm that the sample announcements and departments appear.
3. Open Admin Login and sign in with the account created in step 4.
4. Add a test announcement.
5. Confirm it appears in the dashboard, Home (if among the latest four), and Announcements.
6. Edit its title or content and save. Confirm the updated text appears on the public pages.
7. Delete the test announcement. Confirm it disappears from the dashboard and public pages.
8. Sign out and try opening `/dashboard.html` directly. It should redirect to the login page.
9. While signed out, try sending a POST/PUT/DELETE request. The API should return HTTP 401.

You can also verify the database directly in PostgreSQL:

```sql
SELECT id, title, category, created_at
FROM announcements
ORDER BY created_at DESC;
```

## 8. Render configuration (later deployment)

- Set the web service root directory to `backend` if deploying this repository as a monorepo.
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`
- Add `DATABASE_URL` using the PostgreSQL connection string provided by Render.
- Add a strong `SECRET_KEY`.
- Set `COOKIE_SECURE=1` for HTTPS.
- Keep the frontend folder alongside `backend` in the repository. The Flask application serves it from `../frontend`.

The database connection code supports both local `DB_HOST` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` variables and Render's `DATABASE_URL`.

## Notes

- Docker, VirtualBox and VM deployment are intentionally not configured in this version.
- The PostgreSQL database itself is not included in this ZIP. Its contents are created by `database/init.sql`.
- The `.env` file and real credentials are not included.

## Frontend notes
- `frontend/style.css` is the design of the whole site (public pages and admin pages).
- `frontend/login.html` uses its own `login.css`, so the login page keeps its original look.
- `frontend/app.js` loads departments and announcements from the API and handles login, add, edit and delete.
- Department pictures are in `frontend/img/dept/<name>.svg`.
