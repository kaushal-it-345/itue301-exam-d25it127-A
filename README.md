# SwiftParcel Courier Booking & Tracking System

ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (Set A)  
Repository: `itue301-exam-d25it127-A`

---

## Project Overview

SwiftParcel is a full-stack courier booking and parcel tracking platform built with:
- **Frontend:** React (Vite), React Router DOM, Context API (`AuthContext`)
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `events`
- **Database:** MongoDB with Mongoose (`Customer`, `Hub`, `Parcel`)

### Charge Calculation Rule
$$\text{charge} = \text{round}\big((50 + 20 \times \text{weightKg}) \times (\text{express} ? 1.5 : 1)\big)$$
For example, a `2 kg` express parcel costs `(50 + 40) × 1.5 = ₹135`.

---

## Folder Structure

```text
itue301-exam-d25it127-A/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Setup & Run Instructions

### 1. MongoDB Setup
1. Start a local MongoDB server (`mongodb://127.0.0.1:27017/swiftparcel`) or create a MongoDB Atlas cluster and copy its connection URI.
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=replace_with_a_strong_random_secret
   PORT=5000
   ```
3. Seed initial hubs (4 hubs, including 1 with `isOperational: false`) and demo accounts (`agent@swiftparcel.in` / `Agent@123`, `customer@swiftparcel.in` / `Customer@123`):
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   > Note: `POST /api/v1/auth/register` always assigns `role: "customer"`. Agent accounts are created directly in MongoDB (handled by `seed.js` or via MongoDB Compass/mongosh).

### 2. Backend Run Instructions
```bash
cd backend
npm install
npm start
# or: node server.js
```
The Express API runs at `http://localhost:5000` exposing endpoints under `/api/v1/`.

### 3. Frontend Run Instructions
1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install dependencies and start Vite:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. To verify production bundle splitting:
   ```bash
   npm run build
   ```

---

## API Endpoints & Richardson Maturity Model

### Endpoints (`/api/v1`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (`bcrypt` hash, role forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1h JWT (`{ id, role }`) |
| `GET` | `/api/v1/hubs` | Public | List hubs (`node-cache` 60s TTL, `X-Cache: MISS/HIT`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate hubs cache |
| `POST` | `/api/v1/parcels` | Customer | Book parcel, compute charge server-side, emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels sorted newest first |
| `GET` | `/api/v1/parcels/track/:trackingId` | Public | Look up parcel tracking timeline and status by tracking ID |
| `GET` | `/api/v1/parcels` | Agent | List all parcels for status updates in Agent Panel |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel parcel if `status === 'booked'` (`403` if not owner) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Move parcel strictly forward (`booked → in-transit → out-for-delivery → delivered`) |

### Richardson Maturity Model Justification
This API reaches **Level 2** of the Richardson Maturity Model because it separates endpoints into resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses return structured JSON data without hypermedia (`HATEOAS`) navigation links.

---

## Task 2: Lazy Loading Bundle Size Comparison

Measured via `npm run build` (`vite build`) in `/frontend`:

| Build Configuration | Main JS Bundle File | Main JS Bundle Size | Lazy Chunk (`AgentPanel`) |
| --- | --- | --- | --- |
| **Before** (`static import` of `AgentPanel`) | `dist/assets/index-BXO6ZRQx.js` | `183.66 kB` (`58.47 kB` gzip) | None (bundled into main JS) |
| **After** (`React.lazy` + `Suspense`) | `dist/assets/index-B0E0TWXZ.js` | `180.71 kB` (`58.18 kB` gzip) | `dist/assets/AgentPanel-B5_y5Aoa.js` (`4.29 kB`, `1.61 kB` gzip) |

---

## Task 5(b): `GET /api/v1/hubs` Cache Timing Evidence

Measured against the live Express API connected to MongoDB Atlas (`3` cache `MISS` requests after `PATCH /api/v1/hubs/:id` invalidation and `3` cache `HIT` requests):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | 93.74 ms | 3.52 ms |
| 2 | 32.30 ms | 1.94 ms |
| 3 | 32.17 ms | 2.74 ms |
| **Average** | **52.74 ms** | **2.73 ms** |

**Interpretation:** Cache `HIT` requests averaged **2.73 ms** (~19x faster than the **52.74 ms** `MISS` average) because `node-cache` serves the hub list directly from in-process RAM instead of making a network round-trip and query to MongoDB Atlas.

---

## Task 5(d): Horizontal Scaling Analysis (3 Backend Instances Behind a Load Balancer)

With 3 Express instances behind a load balancer, `node-cache` fails because each instance keeps an isolated in-memory cache—invalidating `'hubs:all'` on one instance leaves stale hub data cached on the other two instances. Similarly, an in-process `EventEmitter` only dispatches `'parcel-booked'` events inside the single Node.js worker that handled the request, so background work cannot be balanced across instances and in-flight jobs are lost if that process restarts. To preserve stateless service design—where any instance can handle any request identically without holding local state—replace `node-cache` with a shared external cache such as **Redis**, and replace `EventEmitter` with a durable distributed message queue/broker such as **BullMQ (Redis)** or **RabbitMQ**.
