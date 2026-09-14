# Truck Management System — Frontend

React + Vite dashboard for managing a fleet of trucks.

## Setup

```bash
npm install
```

`.env` is already configured to point at `http://127.0.0.1:8000` (the backend). Change `VITE_API_URL` if your backend runs elsewhere.

## Run

```bash
npm run dev
```

Visit http://localhost:5173

Make sure the backend (`../backend`) is running first — the dashboard, trucks list, and forms all depend on it.

## Architecture

```
Pages -> Context/Hooks -> api/truckApi.js -> api/api.js -> FastAPI backend
```

- **api/** — all HTTP calls, no UI logic
- **components/** — reusable UI pieces (table, form, cards, badges, modal)
- **pages/** — full screens routed via React Router
- **layouts/** — shared page chrome (sidebar + navbar)
- **hooks/useTrucks.js** — truck CRUD state logic
- **context/TruckContext.jsx** — shares that state across the whole app, avoiding prop drilling
- **utils/** — constants and formatting helpers
