# CloudResolve

## 1. Project Description

CloudResolve is a cloud incident management web application for IT teams. Team members can log incidents affecting their cloud services, give each a priority, assign it to someone, track its status from **Open** through **In Progress** to **Resolved**, and see the overall picture on a statistics dashboard.

It is a full **MERN** stack application written in simple, maintainable JavaScript, with a separate `server/` (REST API) and `client/` (single-page app). There is no authentication; see [Known Limitations](#9-known-limitations).

## 2. Features

- **Dashboard**: total incidents, counts by status, critical unresolved incidents, breakdowns by status and priority, and the five most recent incidents
- **Incident CRUD**: create, view, edit and delete (with a confirmation dialog), plus a quick status dropdown on every row
- **Priority levels**: Low, Medium, High, Critical
- **Status values**: Open, In Progress, Resolved
- **Assignee** and affected **cloud service** for each incident (defaults to "Unassigned")
- **Search** across title, description, assignee and service, with a debounced search box
- **Filters** by status, priority and assignee, and **sorting** by newest, oldest, recently updated, priority or title
- **Validation** on both sides: the React form mirrors the Mongoose schema rules, and server errors are shown per field
- **Error handling**: consistent JSON errors from the API (400 / 404 / 500) and friendly messages with a Retry button in the UI
- **Timestamps**: automatic `createdAt` / `updatedAt`, and a `resolvedAt` date that is set when an incident is resolved and cleared when it is reopened
- **Responsive layout**: on small screens the incident table turns into cards
- **Optional seed data**: 12 realistic sample incidents

## 3. Technologies

Installed versions, as resolved by `npm install`:

| Layer | Technology |
|---|---|
| Runtime | Node.js (developed on v24.19.0; Node 18+ required) |
| Database | MongoDB, Mongoose 8.24.15 |
| Backend | Express 4.22.3, cors 2.8.6, dotenv 16.6.1, morgan 1.12.1 |
| Frontend | React 18.3.1, React DOM 18.3.1, React Router 6.30.6 |
| Build tool | Vite 6.4.6, @vitejs/plugin-react 4.7.0 |
| Testing | Jest 29.7.0, Supertest 7.3.2, mongodb-memory-server 10.4.3 |
| Dev tooling | nodemon 3.1.14 |
| Styling | Plain CSS with CSS variables (no UI library) |

## 4. Architecture

```
cloudresolve-mern/
├── package.json                  # convenience scripts for both apps
├── screenshots/                  # application screenshots used below
├── server/                       # Express + Mongoose REST API (CommonJS)
│   ├── .env.example
│   ├── src/
│   │   ├── config/db.js                     # MongoDB connect/disconnect, MONGODB_URI check, connection events
│   │   ├── models/Incident.js               # schema, validation, enums, timestamps, resolvedAt hooks
│   │   ├── controllers/incidentController.js# list/search/filter/sort, stats, CRUD
│   │   ├── routes/incidentRoutes.js         # /api/incidents routes
│   │   ├── middleware/
│   │   │   ├── validateObjectId.js          # 400 for malformed ids
│   │   │   ├── notFound.js                  # 404 for unknown routes
│   │   │   └── errorHandler.js              # central error -> JSON response mapping
│   │   ├── seed/seed.js                     # optional sample data (12 incidents)
│   │   ├── app.js                           # Express app (exported for tests)
│   │   └── server.js                        # loads .env, connects to MongoDB, starts HTTP server
│   └── tests/incidents.test.js              # Jest + Supertest API tests (in-memory MongoDB)
└── client/                       # React + Vite single-page app (ESM)
    ├── .env.example
    ├── vite.config.js                       # dev proxy /api -> http://localhost:5000
    └── src/
        ├── api/incidents.js                 # fetch wrapper + ApiError with field errors
        ├── pages/Dashboard.jsx              # statistics overview
        ├── pages/Incidents.jsx              # list, filters, create/edit/delete
        ├── components/                      # Navbar, StatCard, StatsBreakdown, Badge, Filters,
        │                                    # IncidentTable, IncidentForm, Modal, ConfirmDialog,
        │                                    # Loader, ErrorMessage
        ├── utils/format.js
        └── index.css                        # responsive styles
```

**Request flow:** React page → `api/incidents.js` (fetch) → Express route → `validateObjectId` (for `/:id` routes) → controller → Mongoose model → MongoDB. Any error in a controller goes to `errorHandler`, which returns a consistent body: `{ "message": "...", "errors": { "field": "..." } }`.

### Incident model

| Field | Type | Rules |
|---|---|---|
| `title` | String | required, trimmed, 3–120 characters |
| `description` | String | required, trimmed, 10–2000 characters |
| `priority` | String | `Low` \| `Medium` \| `High` \| `Critical` (default `Medium`) |
| `status` | String | `Open` \| `In Progress` \| `Resolved` (default `Open`) |
| `assignee` | String | trimmed, max 80 (default `Unassigned`) |
| `service` | String | trimmed, max 80, optional |
| `resolvedAt` | Date | set when status becomes `Resolved`, cleared otherwise |
| `createdAt` / `updatedAt` | Date | Mongoose `timestamps: true` |

Only `title`, `description`, `priority`, `status`, `assignee` and `service` can be set through the API. Any other field in a request body (for example `resolvedAt` or `createdAt`) is ignored.

## 5. Setup Instructions

**Prerequisites:** Node.js 18+ with npm, and a MongoDB instance (local `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string).

```bash
# 1. Clone and enter the project
git clone https://github.com/raksha1702/cloudresolve-mern.git
cd cloudresolve-mern

# 2. Install dependencies for server and client
npm run install:all
#    (same as: npm install --prefix server && npm install --prefix client)

# 3. Configure the server environment
cp server/.env.example server/.env
#    then edit server/.env and set MONGODB_URI

# 4. (Optional) Load the 12 sample incidents
npm run seed
```

### Environment variables

`server/.env` (copy from `server/.env.example`):

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGODB_URI` | yes | — | MongoDB connection string |
| `PORT` | no | `5000` | API port |
| `CLIENT_ORIGIN` | no | `http://localhost:5173` | Origin allowed by CORS |
| `NODE_ENV` | no | — | `development`, `production` or `test` |

`client/.env` (optional, copy from `client/.env.example`):

| Variable | Description |
|---|---|
| `VITE_API_URL` | API base URL for production builds. Leave empty to use the relative `/api` path through the Vite proxy. |

If `MONGODB_URI` is missing or MongoDB can't be reached, the server prints a clear error and exits with code 1 instead of starting in a broken state. `.env` files are excluded by `.gitignore`.

## 6. Execution Instructions

**Development** (two terminals):

```bash
npm run dev:server     # API on http://localhost:5000 (nodemon)
npm run dev:client     # UI  on http://localhost:5173 (Vite, proxies /api to :5000)
```

Then open http://localhost:5173.

**Seed data:**

```bash
npm run seed                            # replace all incidents with 12 samples
npm run seed:destroy --prefix server    # delete all incidents
```

**Tests:**

```bash
npm test               # same as: npm test --prefix server
```

**Production build:**

```bash
npm run build                   # builds client/dist
npm start --prefix server       # runs the API with node
```

Serve `client/dist` from any static host, and set `VITE_API_URL` at build time to point to the API.

## 7. API Endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/health` | API and database connection status | 200 | — |
| GET | `/incidents` | List incidents (query params below) | 200 | 400 |
| GET | `/incidents/stats` | Dashboard statistics | 200 | — |
| GET | `/incidents/:id` | Get one incident | 200 | 400, 404 |
| POST | `/incidents` | Create an incident | 201 | 400 |
| PUT / PATCH | `/incidents/:id` | Update an incident (partial updates allowed) | 200 | 400, 404 |
| DELETE | `/incidents/:id` | Delete an incident | 200 | 400, 404 |

**Query parameters for `GET /incidents`:**
- `search`: case-insensitive text match on title, description, assignee and service
- `status`, `priority`: exact enum value
- `assignee`: exact match, case-insensitive
- `sort`: `newest` (default), `oldest`, `updated`, `priority` or `title`

**Example request:**

```bash
curl -X POST http://localhost:5000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{"title":"API gateway 502s","description":"Intermittent 502s in us-east-1","priority":"Critical","assignee":"Priya"}'
```

**Example validation error (400):**

```json
{ "message": "Validation failed", "errors": { "title": "Title is required" } }
```

## Screenshots

Captured from the running application at `http://localhost:5173` with the 12 sample incidents loaded.

**Dashboard: statistics cards and breakdowns by status and priority**

![Dashboard](screenshots/dashboard.png)

**Dashboard: Recent incidents section** (file name: `codezerotasks.png`)

![Dashboard recent incidents](screenshots/codezerotasks.png)

**Incidents list: priority badges, status dropdowns, assignees, edit and delete actions**

![Incidents list](screenshots/incidents.png)

**Create incident form (modal)**

![Create incident](screenshots/createincident.png)

## 8. Test Results

These are actual results from running the commands in this repository.

**API tests: `npm test --prefix server`**

```
PASS tests/incidents.test.js
Test Suites: 1 passed, 1 total
Tests:       26 passed, 26 total
```

The 26 tests run with Jest and Supertest against an in-memory MongoDB (mongodb-memory-server) and cover:

| Area | Tests |
|---|---|
| Database config | clear error when `MONGODB_URI` is missing |
| Health | status `ok` and database `connected` |
| Create | defaults and timestamps; missing required fields; invalid priority and status; title too short; non-editable fields ignored; `resolvedAt` set when created as Resolved; malformed JSON |
| List | all incidents; filter by status and priority; filter by assignee (case-insensitive); search with regex characters escaped; sort by priority; invalid status filter → 400 |
| Get by id | found; invalid id → 400; missing → 404 |
| Update | `resolvedAt` set on Resolved and cleared on reopen; enum validation; empty update → 400; missing → 404 |
| Delete | deleted; already deleted → 404 |
| Stats | totals by status and priority, critical-open count, recent list |
| Unknown route | 404 JSON |

**Production build: `npm run build --prefix client`**

```
vite v6.4.6 building for production...
✓ 46 modules transformed.
dist/index.html                  0.66 kB │ gzip:  0.42 kB
dist/assets/index-CF8SK0Og.css   8.62 kB │ gzip:  2.56 kB
dist/assets/index-Hu4p-KQN.js  182.12 kB │ gzip: 58.83 kB
✓ built in 718ms
```

**MongoDB connection and seed data:** the developer ran the app against a real MongoDB instance. The connection succeeded, and `npm run seed` inserted the 12 sample incidents. The dashboard screenshot above shows those 12 incidents (Open 5, In Progress 3, Resolved 4).

**Dependency audit:** `npm install` reported 24 vulnerabilities in the server dependency tree (20 moderate, 4 critical) and 2 in the client (1 moderate, 1 high). They haven't been investigated yet; see Known Limitations.

## 9. Known Limitations

- **No authentication or authorisation.** Anyone who can reach the API can read and change every incident. Do not expose it publicly as-is.
- **No pagination.** The list returns every matching incident, which is fine for hundreds of records but not for very large datasets.
- **Regex search, not a full-text index.** Search is case-insensitive and escapes special characters, but it will slow down on large collections.
- **No real-time updates.** Changes made by other users appear only after a refresh or an action in the UI.
- **No audit history, comments or attachments** on incidents.
- **No rate limiting.**
- **Frontend not covered by automated tests.** Only the API has tests; the UI was checked by hand in the browser.
- **Unresolved npm audit findings.** See the Test Results section; run `npm audit --prefix server` and `npm audit --prefix client` before production use.

## Code0 Usage

CloudResolve was built with **Code-Zero (Code0)**, Frigga Cloud's coding agent inside VS Code. These are the four real activities from this project's development, in order.

### Activity 1: Planning the application and getting the plan approved

- **What happened:** I asked Code0 to build the complete MERN application. Code0 classified the request as a feature, not a quick edit, so it opened a work item and wrote an implementation plan before touching any code. The plan covered folder structure, model rules, endpoints, tests, risks and the exact verification commands. The first submission was flagged for missing Context and Verification sections, because only a pointer to the plan file had been sent. Code0 resubmitted the full plan, and it passed with no issues.
- **How Code0 helped:** It turned a one-paragraph request into a reviewable plan with a four-task tree (server scaffold → API tests, React client → README and verification). It also limited what could be run to four commands: `npm install --prefix server`, `npm install --prefix client`, `npm test --prefix server` and `npm run build --prefix client`.
- **My independent verification:** I reviewed the plan in the Code0 panel and approved it. Code0 cannot approve its own plans.
- **Outcome:** An approved plan with four tasks, which shaped everything that followed.

### Activity 2: Resolving the "no repository" blocker

- **What happened:** The first "Run all" was blocked. Code0 tried to write the first file (`.gitignore`) and the write was refused, because the working folder was not a git repository CodeZero knew about. Code0 stopped instead of working around the restriction, explained why, and gave the steps to add a repository.
- **How Code0 helped:** It diagnosed the cause, wrote nothing outside an approved repository, and pointed to the right CodeZero action ("Add a repository…").
- **My independent verification:** I created the GitHub repository `raksha1702/cloudresolve-mern`, added it to CodeZero and cloned it locally. Then I ran "Run all" again.
- **Outcome:** The plan was attached to the new repository on `main`, and implementation could start.

### Activity 3: Building the backend and API tests

- **What happened:** Code0 built the Express/Mongoose server: the MongoDB connection module with the `MONGODB_URI` check and connection error handling, the validated Incident schema with enums, timestamps and `resolvedAt` hooks, the controller, routes, middleware and seed script. It then wrote 26 API tests and ran them.
- **How Code0 helped:** It applied validation, mass-assignment protection, regex escaping for search, and central error handling consistently. It also reported the npm audit warnings it found during installation instead of hiding them.
- **My independent verification:** I configured `server/.env` with my own MongoDB connection string and ran the seed script. The MongoDB connection succeeded and the 12 sample incidents were inserted.
- **Outcome:** `npm test --prefix server` → **26 passed, 26 total**. The backend works against a real MongoDB instance.

### Activity 4: Building the React client, verifying the build and documenting

- **What happened:** Code0 built the Vite React client (dashboard, incident list with search, filters and sorting, create/edit modal with validation, delete confirmation, responsive CSS). It ran the production build and wrote the README. It then ran all four approved verification commands again as a final check.
- **How Code0 helped:** Code0 built the whole UI, ran the build, and reported real command output for each task as completion evidence.
- **My independent verification:** I ran the application locally and checked it in the browser at `http://localhost:5173`. The dashboard showed the 12 seeded incidents with the expected status and priority breakdowns. The incident list displayed them with priorities, statuses and assignees, and the New incident form opened with all fields (see [Screenshots](#screenshots)). The work was committed to the repository from my account.
- **Outcome:** `npm run build --prefix client` → **built successfully** (46 modules, 182 kB JS / 58.8 kB gzip). The working UI is shown in the screenshots.
