# Delivery Management System

A web-based Delivery Management System developed for the SWE30003 Software Architectures and Design project.

The application supports delivery requests, customer management, staff allocation, quotations, payment recording, delivery tracking and reporting.

## 1. Technologies Used

**Frontend**
- HTML
- CSS
- JavaScript

**Backend**
- Python
- FastAPI
- Uvicorn
- SQLAlchemy

**Database**
- SQLite

## 2. Prerequisites

Before running the application, ensure you have installed:

- Python 3.10 or newer
- Git
- A web browser
- VS Code (recommended)

## 3. Clone the Repository

Open a terminal and run:

```bash
git clone https://github.com/NicholasPaulC/-delivery-management-system.git
cd -- -delivery-management-system
```

To use a specific branch, such as `db_fixes`:

```bash
git fetch origin
git switch db_fixes
```

## 4. Install Backend Dependencies

From the main project directory, create a Python virtual environment.

**macOS / Linux**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

**Windows PowerShell**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

Install the required dependencies:

```bash
python -m pip install fastapi "uvicorn[standard]" sqlalchemy python-dotenv
```

If the repository contains a `requirements.txt` file, use it to install the project's pinned dependencies instead:

```bash
python -m pip install -r requirements.txt
```

## 5. Configure the Database

The application uses a SQLite database.

Create a file called `.env` inside the `backend` directory.

The folder structure should resemble:

```text
-delivery-management-system/
├── backend/
│   ├── .env
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   └── routers/
├── frontend/
│   └── DeliveryManagementSystem/
├── delivery.db
└── README.md
```

Inside `backend/.env`, add:

```env
DATABASE_URL=sqlite:///./delivery.db
```

This configuration assumes the backend loads `backend/.env`, the SQLite database exists in the project root and commands are executed from that root directory.

**Database schema**

If you are using an older database, check whether the `deliveries` table contains the `completed_at` column:

```bash
sqlite3 delivery.db "PRAGMA table_info(deliveries);"
```

If the column is missing, back up the database:

```bash
cp delivery.db delivery_backup.db
```

Then run:

```bash
sqlite3 delivery.db "ALTER TABLE deliveries ADD COLUMN completed_at DATETIME;"
```

Do not run this command again if `completed_at` already exists.

**Note:** SQLite databases are local files. Each developer has separate data unless the application is configured to use a shared database or backend.

## 6. Start the Backend

Open a terminal in the main project directory.

Activate your Python virtual environment if necessary.

Start FastAPI:

```bash
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

A successful startup should display:

```text
INFO: Uvicorn running on http://127.0.0.1:8000
INFO: Application startup complete.
```

The backend is now running at:

http://127.0.0.1:8000

Interactive API documentation:

http://127.0.0.1:8000/docs

Health check:

http://127.0.0.1:8000/health

Keep this terminal running while using the application.

## 7. Start the Frontend

Open a **second terminal**.

Navigate to the frontend directory:

```bash
cd frontend/DeliveryManagementSystem
```

Start a local HTTP server:

```bash
python3 -m http.server 5500
```

On Windows, use `python` instead of `python3` if necessary.

Open your browser and navigate to:

http://localhost:5500

The Delivery Management System should now load.

## 8. Frontend API Configuration

The frontend must communicate with the FastAPI backend on port `8000`.

Check the API configuration in:

```text
frontend/DeliveryManagementSystem/js/services/api.js
```

Ensure the backend URL is configured as:

```javascript
const API_BASE = "http://127.0.0.1:8000";
```

If you encounter connection errors, search the frontend code for outdated references to port `8001`.

The backend CORS configuration must also allow the frontend origin:

```text
http://localhost:5500
```

## 9. Running the Complete Application

Both servers must be running simultaneously.

| Component | Address |
|---|---|
| Frontend | http://localhost:5500 |
| Backend | http://127.0.0.1:8000 |
| API Documentation | http://127.0.0.1:8000/docs |

Use the frontend to interact with the Delivery Management System. The frontend communicates with FastAPI, which performs database operations through SQLAlchemy.

To stop either server, press `Ctrl + C` in the corresponding terminal.




Payment processing is simulated for demonstration purposes. Production deployment would require additional security, authentication, database migration management and configuration.
