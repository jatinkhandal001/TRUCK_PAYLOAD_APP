# Truck Management System — Backend

FastAPI + MongoDB backend for managing a fleet of trucks.

## Setup

```bash
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env        # then fill in MONGO_URI and JWT_SECRET
```

## Run

```bash
uvicorn app.main:app --reload
```

API docs: http://127.0.0.1:8000/docs

Set `JWT_SECRET` in `.env` before using authentication. Create the first admin with `python -m app.create_admin` (reads ADMIN_EMAIL / ADMIN_PASSWORD from `.env`),
then log in at `POST /auth/login` and use the bearer token for protected
mutations, GPS updates, analytics, notifications, and driver/customer endpoints.

## Endpoints

| Method | Path                | Description                          |
|--------|---------------------|---------------------------------------|
| POST   | /trucks              | Create a truck                        |
| GET    | /trucks              | List trucks (optional ?status=&search=) |
| GET    | /trucks/{truck_id}   | Get one truck                         |
| PATCH  | /trucks/{truck_id}   | Partially update a truck              |
| DELETE | /trucks/{truck_id}   | Delete a truck                        |
| POST   | /auth/register        | Create a company_member account       |
| POST   | /auth/login           | Get a JWT access token                |
| POST   | /drivers              | Add a driver                          |
| POST   | /customers            | Add a customer                        |
| POST   | /trucks/{id}/locations | Record a GPS update                  |
| GET    | /trucks/{id}/locations | GPS history                           |
| GET    | /analytics/summary    | Fleet and revenue metrics             |

## Architecture

```
routes -> services -> repositories -> MongoDB
```

- **routes** — HTTP layer only, no business logic
- **services** — business rules (duplicate checks, capacity validation)
- **repositories** — raw PyMongo operations only
- **models** — Pydantic schemas (TruckCreate / TruckUpdate / TruckResponse)
