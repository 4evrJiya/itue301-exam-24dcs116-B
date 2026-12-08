# SwiftParcel – Courier Booking & Tracking System

ITUE301: Advanced Web Development Frameworks – Open-Book Practical Examination (**Set A**)

| | |
|---|---|
| **Roll No** | 24DCS116 |
| **Batch** | B |
| **Stack** | React (Vite) · Express.js · MongoDB + Mongoose · JWT · bcrypt · node-cache · Node.js EventEmitter |

Customers book and track parcels, delivery agents move parcels through their delivery stages, and the frequently-read hub list is served from an in-memory cache. Booking notifications run in the background through a custom event emitter.

---

## Project structure

```
backend/
  server.js                    Express app (middleware, routes, 404, error handler)
  seed.js                      Seeds hubs + agent/admin accounts
  config/db.js                 MongoDB connection (MONGO_URI)
  models/                      Customer, Hub, Parcel (Mongoose schemas + validation)
  middleware/                  requestLogger, authGuard, authorize, validateParcel, notFound, errorHandler
  controllers/                 auth, hub, parcel logic
  routes/                      /api/v1/auth, /api/v1/hubs, /api/v1/parcels
  utils/                       calculateCharge, node-cache instance
  events/parcelEvents.js       Custom EventEmitter (one shared instance)
  listeners/notificationListener.js   Simulated 2 s SMS on "parcel-booked"
frontend/
  src/pages/                   LoginPage, BookParcelPage, MyParcelsPage, AgentPanel (lazy)
  src/components/              NavBar, ParcelCard, ProtectedRoute
  src/context/AuthContext.jsx  Global auth state { customer, token, role } + login()/logout()
docs/
  build-before-lazy.txt / build-after-lazy.txt   Raw `npm run build` output
  SwiftParcel.postman_collection.json            All API requests for Postman
```

---

## How to run

### Prerequisites
- Node.js 18+ (tested on Node 24.5)
- MongoDB Community Server running locally on `mongodb://127.0.0.1:27017` (tested on 8.2)

### MongoDB setup
1. Install MongoDB Community Server and make sure the **MongoDB** Windows service is running (or start `mongod`).
2. No manual database creation is needed – the `swiftparcel` database and the `customers`, `hubs`, `parcels` collections are created automatically.
3. Seed the hubs and staff accounts (step 2 below). Open MongoDB Compass at `mongodb://127.0.0.1:27017` to view the data.

### 1. Backend
```bash
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env  – then set a long random JWT_SECRET
npm run seed                # 4 hubs (Surat Hub is NOT operational) + agent and admin accounts
npm start                   # or: node server.js   ->  http://localhost:5000
```

`backend/.env`:
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=<long random string>
```

### 2. Frontend
```bash
cd frontend
npm install
copy .env.example .env      # VITE_API_URL=http://localhost:5000/api/v1
npm run dev                 # http://localhost:5173
```

### Test accounts (created by `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Agent | agent@swiftparcel.com | agent123 |
| Admin | admin@swiftparcel.com | admin123 |
| Customer | register from the Login page ("Register here") – registration always creates a **customer** | |

---

## API (base URL `/api/v1`)

| # | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| 1 | POST | `/auth/register` | Public | Register (bcrypt hash, role is always `customer`) → 201 / 409 duplicate email |
| 2 | POST | `/auth/login` | Public | Returns JWT `{ id, role }`, expires in 1 h → 200 / 401 |
| 3 | GET | `/hubs` | Public | All hubs, cached 60 s (`X-Cache: MISS/HIT`) |
| 4 | PATCH | `/hubs/:id` | Agent | Toggles `isOperational`, clears the hubs cache |
| 5 | POST | `/parcels` | Customer | Book parcel; server computes charge + trackingId → 201 |
| 6 | GET | `/parcels/my` | Customer | Own parcels, newest first, origin hub populated |
| 7 | PATCH | `/parcels/:id/cancel` | Owner | Cancel only when `booked` (403 if not owner, 400 if not booked) |
| 8 | PATCH | `/parcels/:id/status` | Agent | Body `{ "status": "<next>" }`; forward one step only, else 400 |

`:id` is the parcel's / hub's MongoDB `_id`. Protected routes need `Authorization: Bearer <token>`.

**Business rules**
- Charge = `50 + 20 × weightKg`, × 1.5 for express, rounded to the nearest rupee (2 kg express = ₹135). Any `charge` sent by the client is ignored.
- Tracking ID = `SP` + timestamp + 3 random digits (e.g. `SP1796716878042957`).
- Booking from a missing or non-operational hub → 400.
- Status flow: `booked → in-transit → out-for-delivery → delivered`. Backward or skipped moves → 400.

**Middleware (`backend/middleware/`)**
- `requestLogger` – global; logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on `res.on('finish')`.
- `authGuard` – verifies the Bearer JWT, sets `req.user = { id, role }`, 401 if missing / invalid / expired.
- `authorize(...roles)` – 403 if `req.user.role` is not allowed.
- `validateParcel` – 400 before any DB call if `destinationCity` is empty, `weightKg` is not a number, or `serviceType` is not allowed.
- `notFound` (404) and `errorHandler` (registered last) – always `{ success: false, message }`, never a stack trace.

**Error mapping:** Mongoose `ValidationError` → 400 with an `errors` list · duplicate key `11000` → 409 · `CastError` (bad ObjectId) → 400 · malformed JSON → 400 · anything else → 500 `Internal server error`. Password hashes are never returned (`select: false` on the schema + safe response objects).

### Richardson Maturity Model
**Level 2.** The API exposes separate resources (`/auth`, `/hubs`, `/parcels`, `/parcels/:id/...`) and uses the proper HTTP verbs (GET, POST, PATCH) with meaningful status codes (200, 201, 400, 401, 403, 404, 409, 500). It is not Level 3 because responses do not include hypermedia links (HATEOAS) to the next possible actions.

### Task 3 – API test results
All 8 endpoints and their error paths were tested with the Postman collection in [`docs/`](docs/SwiftParcel.postman_collection.json) (31/31 checks passed). Response times are from the Postman screenshots in the report.

| Request | Expected | Actual | Time |
|---|---|---|---|
| POST /auth/register (new email) | 201 | 201 | – |
| POST /auth/register (same email again) | 409 | 409 | 7 ms |
| POST /auth/login (wrong password) | 401 | 401 | – |
| POST /parcels (2 kg express, customer) | 201, charge 135 | 201, charge 135 | 21 ms |
| POST /parcels (weightKg 50) | 400 ValidationError | 400 | 9 ms |
| POST /parcels (invalid body) | 400 validateParcel | 400 | – |
| POST /parcels (non-operational hub) | 400 | 400 | – |
| POST /parcels (as agent) | 403 | 403 | – |
| GET /parcels/my (no token) | 401 | 401 | – |
| PATCH /parcels/:id/status (skip to delivered) | 400 | 400 | – |
| PATCH /parcels/:id/cancel (non-owner) | 403 | 403 | – |
| PATCH /parcels/:id/cancel (in-transit parcel) | 400 | 400 | – |
| PATCH /parcels/abc123/cancel (bad ObjectId) | 400 CastError | 400 | – |
| PATCH /hubs/:id (as customer) | 403 | 403 | – |
| GET /api/v1/unknown | 404 | 404 | – |

---

## Task 2 – Lazy loading & bundle size

`AgentPanel` is loaded with `React.lazy(() => import('./pages/AgentPanel'))` inside `<Suspense fallback="Loading agent tools…">`, so Vite builds it into its own chunk (`AgentPanel-*.js`) that is downloaded only when `/agent` is opened. Raw build output: [`docs/build-before-lazy.txt`](docs/build-before-lazy.txt), [`docs/build-after-lazy.txt`](docs/build-after-lazy.txt).

| Build | Main JS bundle (`index-*.js`) | gzip | AgentPanel chunk |
|---|---|---|---|
| Before lazy loading | 268.21 kB | 84.90 kB | – (inside main bundle) |
| After lazy loading | 269.88 kB | 85.55 kB | 0.31 kB (separate file) |

**Analysis:** lazy loading worked – AgentPanel is now a separate 0.31 kB chunk that the browser downloads only when an agent opens `/agent` (see the Slow 3G Network screenshot in the report). The main bundle did **not** shrink, though; it grew by about 1.7 kB. The AgentPanel here is only a heading and a placeholder, so moving it out saves just 0.31 kB, while `React.lazy`, `Suspense` and Vite's dynamic-import preload helper add about 2 kB of runtime code to the main bundle. Code splitting pays off when the lazily loaded part is large (charts, editors, full admin tools); for a tiny component the overhead is bigger than the saving. In a real app the agent tools would be much bigger, and then the customers' main bundle would shrink by their full size.

---

## Task 5 – Caching, events and scaling

### (a)(b) node-cache on `GET /api/v1/hubs` (TTL 60 s)
The first request reads MongoDB and stores the result (`X-Cache: MISS`); requests within the next 60 s are served from memory (`X-Cache: HIT`). `PATCH /hubs/:id` deletes the cache key, so the next GET is a MISS with fresh data.

Measured in Postman (`GET http://localhost:5000/api/v1/hubs`):

| Run | X-Cache: MISS (ms) | X-Cache: HIT (ms) |
|---|---|---|
| 1 | 6 | 3 |
| 2 | 8 | 4 |
| 3 | 11 | 4 |
| **Average** | **8.33** | **3.67** |

_(Each MISS was forced with `PATCH /hubs/:id`, which deletes the cache key; the HITs were sent within the 60 s TTL.)_

**Interpretation:** cache HITs averaged 3.67 ms versus 8.33 ms for MISSes, so serving hubs from node-cache is about 2.3× faster because it skips the MongoDB query entirely.

### (c) Event-driven background work
`events/parcelEvents.js` defines `class ParcelEvents extends EventEmitter` and exports one shared instance. After a parcel is saved, `POST /parcels` emits `parcel-booked` with `{ trackingId, destinationCity, email }` and immediately sends the 201. `listeners/notificationListener.js` (registered once in `server.js`) simulates a 2-second SMS, logs `[NOTIFY] start` and `[NOTIFY] done` with timestamps, and catches its own errors. Console evidence – the POST is logged ~2 s **before** the notification finishes:

```
[NOTIFY] start 2026-12-08T08:41:53.797Z - sending SMS for SP1796719313789553 to customer1@swiftparcel.com
[POST] [/api/v1/parcels] [201] [17.50 ms]
[NOTIFY] done  2026-12-08T08:41:55.799Z - SMS sent: parcel SP1796719313789553 to Pune is booked
```

### (d) Scaling to 3 instances behind a load balancer
1. **node-cache breaks:** each of the 3 instances has its own cache, so `PATCH /hubs/:id` on one instance clears only that copy and the others serve stale hubs for up to 60 s. **Replace with Redis** as one shared cache.
2. **EventEmitter breaks:** events reach only listeners in the same process and are lost if that instance crashes or restarts mid-notification. **Replace with a message queue** (RabbitMQ / BullMQ on Redis / Kafka) processed by separate workers with retries.
3. **Stateless design:** moving cache and events out of the process leaves every API instance stateless, so the load balancer can send any request to any instance (JWT auth is already stateless).
