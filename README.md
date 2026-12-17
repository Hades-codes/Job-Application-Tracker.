# JobTrack — Full-Stack Job Application Tracker

JobTrack is a full-stack MERN (MongoDB, Express.js, React, Node.js) web application for organizing, tracking, and analyzing job and internship applications in one centralized workspace.

Built for the **Frigga Cloud Labs Software Developer Intern Technical Assessment**.

---

## Live Demo

- **Frontend (Vercel):** `[Pending Deployment — Add your Vercel URL after deploying]`
- **Backend API (Render):** `[Pending Deployment — Add your Render URL after deploying]`

---

## Problem Statement

Job seekers and students applying across dozens of companies often rely on scattered spreadsheets, notes, or inbox searches. This makes it difficult to:

- Track which stage each application is currently in (`Applied`, `Interview`, `Selected`, `Rejected`, `Offer Received`).
- Keep upcoming interview dates, recruiter contacts, job posting URLs, and interview notes organized in one place.
- Monitor conversion metrics (interview rate, offer rate, monthly application pace) using live data.

**JobTrack** solves this with a clean SaaS-style workspace backed by a validated REST API and persistent MongoDB Atlas storage.

---

## Features

- **Dashboard Overview**
  - Live KPI summary cards (Total Applications, Applied, Interviews, Offers Received, Rejected).
  - Application Status Distribution donut chart and clickable stage breakdown.
  - Upcoming Interviews list sorted chronologically with countdown badges.
  - Recent Applications table and Quick Add modal.
- **Full Application Management (CRUD)**
  - Create, inspect, edit, and delete job applications with confirmation dialogs and toast notifications.
  - Dedicated Application Details page showing job posting links, timeline dates, recruiter details (`mailto:` link), quick stage switcher, and notes.
- **Search, Filter, Sort & Pagination**
  - Debounced search across company name and position (with regex-safe backend matching).
  - Multi-filter support by **Status** and **Job Type** (`Internship`, `Full-time`, `Part-time`, `Contract`).
  - Server-side sorting by Applied Date or Created Date (newest or oldest first) and paginated results.
- **Interactive Kanban Board**
  - Five pipeline columns (`Applied`, `Interview`, `Selected`, `Rejected`, `Offer Received`).
  - Drag-and-drop cards or stage dropdown selector with instant MongoDB persistence.
- **Analytics Dashboard (Recharts)**
  - Real-time visualizations aggregated directly from MongoDB:
    - Applications by Status (Donut Chart)
    - Applications by Job Type (Bar Chart)
    - Monthly Application Activity (Area Chart)
    - Application Conversion Overview & Interview/Offer KPIs
- **Workspace Settings & Validation**
  - Client-side + server-side validation for required fields, valid enums, HTTP/HTTPS URLs, email formats, dates, and max field lengths.
  - Local workspace preferences (`Display Name` and `Default Job Type`) persisted in `localStorage`.

---

## Technology Stack

### Frontend (`/client`)
- **React 19** + **Vite**
- **Tailwind CSS v4**
- **React Router DOM v7**
- **Axios** (centralized API client with error normalization)
- **Recharts** (responsive data visualizations)
- **Lucide React** (icons)

### Backend (`/server`)
- **Node.js** + **Express.js**
- **MongoDB Atlas** + **Mongoose**
- **CORS** + **dotenv**
- **Node.js built-in test runner (`node:test`)** for API integration tests

---

## Architecture

JobTrack follows a decoupled client–server MVC architecture:

```text
React SPA (client/)
   │  Axios HTTP/JSON (/api/*)
   ▼
Express REST API (server/)
   ├── routes/        -> Endpoint routing (/api/health, /api/applications/*)
   ├── controllers/   -> Request parsing, MongoDB queries, aggregations
   ├── utils/         -> Input validation, ObjectId checks, async error wrappers
   ├── middleware/    -> 404 handler & centralized JSON error formatter
   └── models/        -> Mongoose schema, validators, and indexes
   │
   ▼
MongoDB Atlas (jobtrack database)
```

> **Note:** During local development, `client/vite.config.js` proxies `/api/*` requests to `http://localhost:5000`. In standalone production hosting, `VITE_API_URL` points the React build to the deployed Express API URL, while `CLIENT_URL` configures Express CORS.

---

## Folder Structure

```text
.
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── applications/       # ApplicationForm, ApplicationTable, ConfirmDialog, StatCard
│   │   │   ├── layout/             # MainLayout, Navbar, PageContainer, Sidebar
│   │   │   └── ui/                 # Badge, Button, Card, EmptyState, Input, LoadingSpinner, Modal, Select, Textarea
│   │   ├── context/                # ToastContext (global notifications)
│   │   ├── pages/                  # Dashboard, Applications, ApplicationDetails, Kanban, Analytics, Settings, NotFound
│   │   ├── services/               # api.js (Axios instance), applicationService.js
│   │   ├── utils/                  # Shared constants, validation, UTC date formatting, local preferences
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json                 # SPA rewrite configuration for Vercel
│   └── vite.config.js
├── server/                         # Express + Mongoose backend
│   ├── config/db.js                # MongoDB Atlas connection + URI validation
│   ├── controllers/                # applicationController.js (CRUD, stats, upcoming interviews)
│   ├── middleware/                 # errorMiddleware.js, notFoundMiddleware.js
│   ├── models/                     # Application.js schema
│   ├── routes/                     # healthRoutes.js, applicationRoutes.js
│   ├── tests/                      # applications.test.js (Node test runner integration suite)
│   ├── utils/                      # apiError.js, applicationValidation.js, asyncHandler.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── docs/
│   ├── code0-development-log.md    # Development log template & milestone records
│   └── screenshots/                # Add captured application screenshots here
└── README.md
```

---

## Database Model (`Application`)

Defined in `server/models/Application.js` with `timestamps: true` and indexes on `{ status: 1, appliedDate: -1 }`, `{ jobType: 1 }`, `{ interviewDate: 1 }`, and `{ company: 1, position: 1 }`:

| Field | Type | Required | Constraints / Default |
| :--- | :--- | :--- | :--- |
| `company` | String | Yes | Trimmed, max 120 chars |
| `position` | String | Yes | Trimmed, max 120 chars |
| `location` | String | No | Trimmed, max 120 chars, default `""` |
| `jobType` | String (Enum) | No | `Internship`, `Full-time`, `Part-time`, `Contract` (default `Full-time`) |
| `status` | String (Enum) | Yes | `Applied`, `Interview`, `Selected`, `Rejected`, `Offer Received` (default `Applied`) |
| `appliedDate` | Date | No | Default `Date.now` |
| `jobUrl` | String | No | Valid `http://` or `https://` URL when provided |
| `recruiterName` | String | No | Trimmed, max 100 chars, default `""` |
| `recruiterEmail` | String | No | Lowercase valid email format when provided |
| `interviewDate` | Date | No | Optional (`null` by default) |
| `notes` | String | No | Trimmed, max 2000 chars, default `""` |

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check and live MongoDB connection state |
| `GET` | `/api/applications` | List applications (`search`, `status`, `jobType`, `sort`, `order`, `page`, `limit`) |
| `GET` | `/api/applications/stats` | Aggregated counts by status, job type, monthly activity, and interview/offer rates |
| `GET` | `/api/applications/upcoming-interviews` | Non-rejected future interviews sorted earliest first |
| `GET` | `/api/applications/:id` | Fetch single application by MongoDB `ObjectId` |
| `POST` | `/api/applications` | Create a new application with payload validation |
| `PUT` | `/api/applications/:id` | Update an existing application with payload validation |
| `DELETE` | `/api/applications/:id` | Delete an application by ID |

### Example Request (`POST /api/applications`)

```json
{
  "company": "Frigga Cloud Labs",
  "position": "Software Developer Intern",
  "location": "Remote",
  "jobType": "Internship",
  "status": "Interview",
  "appliedDate": "2026-12-10",
  "interviewDate": "2026-12-22",
  "jobUrl": "https://example.com/careers/intern",
  "recruiterName": "Hiring Team",
  "recruiterEmail": "careers@example.com",
  "notes": "Technical assessment follow-up"
}
```

---

## Installation & Local Setup

### Prerequisites
- **Node.js** v20+ and **npm**
- A **MongoDB Atlas** cluster (or local MongoDB instance)

### 1. Clone the repository

```bash
git clone https://github.com/Hades-codes/Job-Application-Tracker.git
cd Job-Application-Tracker
```

### 2. Configure Environment Variables

**Backend (`server/.env`):**
Copy `server/.env.example` to `server/.env` and replace `<username>`, `<password>`, and `<cluster>` with your MongoDB Atlas credentials:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/jobtrack?retryWrites=true&w=majority
```

**Frontend (`client/.env` - optional locally):**
When running Vite dev server locally, `/api` proxies automatically to `http://localhost:5000`. For custom API URLs or production builds, copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 4. Run Backend & Frontend

**Terminal 1 (Backend on port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend on port 5173):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

### 5. Run Backend Automated Integration Tests

Requires a reachable `MONGO_URI` in `server/.env` (or `.env`). Test records are created with temporary markers and deleted automatically in teardown:

```bash
cd server
npm test
```

---

## Deployment Guide (MongoDB Atlas + Render + Vercel)

1. **Database — MongoDB Atlas**
   - Create a cluster, add a database user with read/write access, and allow network access (`0.0.0.0/0` for dynamic cloud IPs on Render, or specific outbound IPs).
   - Copy the SRV connection string (`mongodb+srv://...`) pointing to the `jobtrack` database.
2. **Backend — Render (Web Service)**
   - Connect your GitHub repository and set **Root Directory** to `server`.
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - Add Environment Variables:
     - `NODE_ENV=production`
     - `MONGO_URI=<your-atlas-connection-string>`
     - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - Verify `https://<your-render-service>.onrender.com/api/health` returns `"database": "connected"`.
3. **Frontend — Vercel**
   - Import the same GitHub repository and set **Root Directory** to `client`.
   - **Framework Preset:** Vite (`npm run build`, output directory `dist`).
   - Add Environment Variable:
     - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - Deploy (`client/vercel.json` handles SPA client-side routing on direct page refreshes).

---

## Screenshots

> Add real screenshots captured from your running application into `docs/screenshots/` and update the links below before submitting:

- `Dashboard View`: `[Add docs/screenshots/dashboard.png]`
- `Applications Management`: `[Add docs/screenshots/applications.png]`
- `Kanban Pipeline Board`: `[Add docs/screenshots/kanban.png]`
- `Analytics Charts`: `[Add docs/screenshots/analytics.png]`

---

## Known Limitations

- **Single-Workspace Mode (No Authentication):** JobTrack does not include user accounts or multi-tenant login; all records live in one workspace collection, and UI preferences (`displayName`, `defaultJobType`) are stored per browser via `localStorage`.
- **Client-Side Pagination on Kanban:** The Kanban board fetches all pages (`limit=100` per request) into memory, which works well for personal job searches (hundreds of records) rather than enterprise datasets of tens of thousands of rows.
- **No Automated Headless Browser E2E Suite:** Backend API integration tests run automatically against MongoDB via `node:test`, while UI interactions are verified manually in the browser.
- **Bundle Size:** Recharts and React bundle together without route-level `React.lazy` code-splitting (~1 MB unsplit minified JS chunk).