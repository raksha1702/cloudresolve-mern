# CloudResolve

CloudResolve is a cloud incident management web app for IT teams. You can log incidents affecting your cloud services, assign them, set a priority, track their status through to resolution, and see an overview on a dashboard.

Built with the **MERN** stack: **M**ongoDB + Mongoose, **E**xpress.js, **R**eact (Vite), **N**ode.js. Plain JavaScript, no authentication.

## Features

- **Dashboard** with totals, counts by status and priority, critical unresolved incidents, and the most recent incidents
- **Incident CRUD**: create, view, edit, delete (with confirmation), plus quick status changes from the list
- **Priority**: Low, Medium, High, Critical. **Status**: Open, In Progress, Resolved
- **Assignee** and the affected **cloud service** for each incident
- **Search** across title, description, assignee and service; **filters** by status, priority and assignee; **sorting**
- **Validation** on both client and server, with per-field error messages
- **Error handling**: clear JSON errors from the API and friendly messages and retry in the UI
- Automatic `createdAt` / `updatedAt` timestamps and a `resolvedAt` date that is kept in sync with the status
- Responsive layout: the table becomes cards on mobile

## Prerequisites

- Node.js 18+ and npm
- MongoDB: a local instance (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

## Setup

```bash
# 1. Install dependencies (server + client)
npm run install:all          # or: npm install --prefix server && npm install --prefix client

# 2. Configure the server
cp server/.env.example server/.env
#    then edit server/.env and set MONGODB_URI

# 3. (Optional) load sample data
npm run seed                 # replaces all incidents with ~12 samples
npm run seed:destroy --prefix server   # deletes all incidents

# 4. Run (two terminals)
npm run dev:server           # API on http://localhost:5000
npm run dev:client           # UI  on http://localhost:5173
```

In development the Vite dev server proxies `/api` to `http://localhost:5000`, so no CORS setup is needed.

### Environment variables

`server/.env`, based on `server/.env.example`:

| Variable        | Required | Default                 | Description                         |
|-----------------|----------|-------------------------|-------------------------------------|
| `MONGODB_URI`   | yes      | —                       | MongoDB connection string           |
| `PORT`          | no       | `5000`                  | API port                            |
| `CLIENT_ORIGIN` | no       | `http://localhost:5173` | Origin allowed by CORS              |
| `NODE_ENV`      | no       | —                       | `development`, `production` or `test` |

`client/.env`, optional, based on `client/.env.example`:

| Variable       | Description                                                   |
|----------------|---------------------------------------------------------------|
| `VITE_API_URL` | API base URL for production builds (e.g. `https://api.example.com`). Leave empty to use relative `/api`. |

If `MONGODB_URI` is missing or MongoDB can't be reached, the server prints a clear message and exits with code 1 instead of starting in a broken state.

### Production build

```bash
npm run build                # builds client/dist
npm start --prefix server    # runs the API with node
```

Serve `client/dist` with any static host and point `VITE_API_URL` (at build time) to the API.

## Architecture

```
cloudresolve-mern/
├── package.json              # convenience scripts for both apps
├── server/                   # Express + Mongoose REST API (CommonJS)
│   ├── .env.example
│   ├── src/
│   │   ├── config/db.js              # MongoDB connect/disconnect, env check, connection events
│   │   ├── models/Incident.js        # Mongoose schema, validation, enums, timestamps, hooks
│   │   ├── controllers/incidentController.js  # request handlers (list/search/filter, stats, CRUD)
│   │   ├── routes/incidentRoutes.js  # /api/incidents routes
│   │   ├── middleware/
│   │   │   ├── validateObjectId.js   # 400 for malformed ids
│   │   │   ├── notFound.js           # 404 for unknown routes
│   │   │   └── errorHandler.js       # central error -> JSON response mapping
│   │   ├── seed/seed.js              # optional sample data
│   │   ├── app.js                    # Express app (exported for tests)
│   │   └── server.js                 # loads .env, connects DB, starts HTTP server
│   └── tests/incidents.test.js       # Jest + Supertest API tests (in-memory MongoDB)
└── client/                   # React + Vite SPA (ESM)
    ├── vite.config.js                # dev proxy /api -> :5000
    └── src/
        ├── api/incidents.js          # fetch wrapper + ApiError
        ├── pages/Dashboard.jsx       # statistics overview
        ├── pages/Incidents.jsx       # list, filters, create/edit/delete
        ├── components/               # Navbar, StatCard, StatsBreakdown, Badge, Filters,
        │                             # IncidentTable, IncidentForm, Modal, ConfirmDialog,
        │                             # Loader, ErrorMessage
        ├── utils/format.js
        └── index.css                 # responsive styles (no UI library)
```

**Request flow:** React page → `api/incidents.js` (fetch) → Express route → `validateObjectId` (for `/:id`) → controller → Mongoose model → MongoDB. Any error thrown in a controller goes through `errorHandler`, which returns a consistent JSON body (`{ message, errors? }`).

### Incident model

| Field         | Type   | Rules                                                      |
|---------------|--------|------------------------------------------------------------|
| `title`       | String | required, trimmed, 3–120 chars                             |
| `description` | String | required, trimmed, 10–2000 chars                           |
| `priority`    | String | `Low` \| `Medium` \| `High` \| `Critical` (default `Medium`) |
| `status`      | String | `Open` \| `In Progress` \| `Resolved` (default `Open`)     |
| `assignee`    | String | trimmed, max 80 (default `Unassigned`)                     |
| `service`     | String | trimmed, max 80, optional                                  |
| `resolvedAt`  | Date   | set automatically when status becomes `Resolved`, cleared otherwise |
| `createdAt` / `updatedAt` | Date | Mongoose `timestamps`                      |

Only `title`, `description`, `priority`, `status`, `assignee` and `service` can be set through the API. Other fields in the request body are ignored.

## API endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint              | Description                         | Success | Errors        |
|--------|-----------------------|-------------------------------------|---------|---------------|
| GET    | `/health`             | API and database status             | 200     |               |
| GET    | `/incidents`          | List incidents (see query params)   | 200     | 400           |
| GET    | `/incidents/stats`    | Dashboard statistics                | 200     |               |
| GET    | `/incidents/:id`      | Get one incident                    | 200     | 400, 404      |
| POST   | `/incidents`          | Create an incident                  | 201     | 400           |
| PUT    | `/incidents/:id`      | Update an incident (partial allowed; PATCH also works) | 200 | 400, 404 |
| DELETE | `/incidents/:id`      | Delete an incident                  | 200     | 400, 404      |

**Query params for `GET /incidents`:** `search` (case-insensitive text across title, description, assignee and service), `status`, `priority`, `assignee` (exact, case-insensitive), `sort` = `newest` (default) \| `oldest` \| `updated` \| `priority` \| `title`.

Example:

```bash
curl -X POST http://localhost:5000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{"title":"API gateway 502s","description":"Intermittent 502s in us-east-1","priority":"Critical","assignee":"Priya"}'
```

Validation error response (400):

```json
{ "message": "Validation failed", "errors": { "title": "Title is required" } }
```

## Testing

```bash
npm test                     # or: npm test --prefix server
```

The API tests use Jest and Supertest against **mongodb-memory-server**, so you don't need a running MongoDB. The first run downloads a MongoDB binary. They cover the missing-URI error, health, create/read/update/delete, validation (required fields, lengths, enums, malformed JSON), ignored non-editable fields, search/filter/sort, `resolvedAt` handling, stats, and 400/404 handling.

## Limitations

- **No authentication or authorisation.** Anyone who can reach the API can read and change all incidents. Do not expose it publicly as-is.
- No pagination: the list returns every matching incident, which is fine for hundreds of incidents but not for very large datasets.
- Search uses case-insensitive regex, not a full-text index, so it will slow down on large collections.
- No real-time updates (WebSockets); refresh or act in the UI to see changes made by others.
- No audit history, comments or attachments on incidents.
- No rate limiting or request logging to persistent storage.
- There are no automated frontend tests; only the API is covered by tests.

## Code0 Usage

<!-- Document how Code0 was actually used during this project. -->

### Activities

### Prompts and plans

### Changes made with Code0

### Notes
