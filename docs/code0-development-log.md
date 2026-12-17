# Code0 Development Log — JobTrack

This document records the genuine development workflow for **JobTrack**, detailing how AI-assisted development (Code0) was used alongside independent verification and debugging.

> **Note:** Sections marked with `[TODO: ...]` are intentional placeholders for you to fill in your own independent manual checks, edits, or Code0 session details before final submission. Never leave unverified claims.

---

## Activity 1: REST API & Mongoose Validation Layer (Phase 3)

- **Development Objective:** Build modular MVC endpoints in Express and Mongoose for listing, searching, filtering, sorting, paginating, creating, updating, deleting, and aggregating job applications.
- **Actual Prompt Used:**
  > "We are starting PHASE 3 of JobTrack. Act as a senior Node.js and Express.js backend engineer... Implement complete REST APIs for managing job applications... Use MVC architecture. Keep controllers separate from routes. Use Mongoose for database operations..."
- **How Code0 Assisted:**
  - Scaffolded `server/controllers/applicationController.js`, `server/routes/applicationRoutes.js`, `server/utils/applicationValidation.js`, and `server/utils/asyncHandler.js`.
  - Implemented regex-escaped search (`company`, `position`), strict enum validation (`status`, `jobType`), `ObjectId` format checks, MongoDB aggregation pipelines for `/stats`, and upcoming interview sorting for `/upcoming-interviews`.
- **What I Independently Reviewed or Verified:**
  - Configured real MongoDB Atlas cluster credentials in `.env` and Atlas Network Access IP allowlisting (`0.0.0.0/0`).
  - `[TODO: Add Postman / curl endpoints you manually tested and any edge cases you checked]`
- **Final Outcome:** Complete REST API mounted at `/api/applications/*` with centralized error handling (`400`, `404`, `409`, `500`) backed by live MongoDB Atlas persistence.

---

## Activity 2: React SaaS Foundation & Core CRUD Workspace (Phases 4 & 5)

- **Development Objective:** Create a reusable React + Tailwind CSS dashboard shell, Axios API service layer, and full CRUD UI for adding, editing, viewing, filtering, and deleting job applications.
- **Actual Prompt Used:**
  > "We are starting PHASE 4/5 of JobTrack... Build the frontend foundation of a professional job tracking SaaS application... Implement the core job application management functionality... Use Axios to communicate with the Express backend. Use real MongoDB-backed API responses."
- **How Code0 Assisted:**
  - Built reusable layout components (`Sidebar`, `Navbar`, `MainLayout`, `PageContainer`) and UI primitives (`Button`, `Card`, `Input`, `Select`, `Textarea`, `Modal`, `Badge`, `LoadingSpinner`, `EmptyState`).
  - Connected `Dashboard`, `Applications`, and `ApplicationDetails` pages to Express endpoints via `client/src/services/applicationService.js`, adding debounced search, status/job-type filters, toast notifications, and delete confirmation dialogs.
- **What I Independently Reviewed or Verified:**
  - `[TODO: Record your manual browser test steps—e.g. creating a new application, refreshing the page to confirm MongoDB persistence, testing empty/invalid form inputs]`
- **Final Outcome:** Responsive React SPA fully wired to real backend API endpoints without mock data.

---

## Activity 3: Kanban Pipeline & Recharts Analytics (Phase 6)

- **Development Objective:** Add a 5-stage Kanban board with persisted status updates, an Analytics view powered by Recharts using real database aggregations, and polished Application Details / Upcoming Interviews views.
- **Actual Prompt Used:**
  > "We are starting PHASE 6 of JobTrack... Add advanced features to the existing JobTrack application without breaking existing functionality. FEATURE 1: KANBAN BOARD... FEATURE 2: ANALYTICS PAGE using Recharts... Use actual database statistics, not invented numbers."
- **How Code0 Assisted:**
  - Implemented `client/src/pages/Kanban.jsx` with drag-and-drop and dropdown stage transitions calling `PUT /api/applications/:id` with optimistic UI updates and rollback on error.
  - Implemented `client/src/pages/Analytics.jsx` rendering real database breakdowns (`PieChart`, `BarChart`, `AreaChart`, conversion overview) and `Dashboard` interview countdowns.
- **What I Independently Reviewed or Verified:**
  - `[TODO: Note what you verified in the browser—e.g. dragging cards across columns, refreshing to confirm MongoDB status update, checking Analytics numbers match Applications table]`
- **Final Outcome:** Live Kanban status management and real-time analytics visualizations synchronized with MongoDB Atlas.

---

## Activity 4: Pre-Submission Audit, Bug Fixes & Automated API Tests (Phase 7)

- **Development Objective:** Audit the full MERN codebase for bugs, security risks, edge cases, and build automated backend integration tests before deployment.
- **Actual Prompt Used:**
  > "We are starting PHASE 7 of JobTrack. Act as a senior software tester and MERN stack debugging engineer. Audit and test the complete JobTrack application before deployment... Add appropriate automated tests where practical."
- **How Code0 Assisted:**
  - Built `server/tests/applications.test.js` using `node:test` covering CRUD, malformed JSON, invalid IDs/URLs/emails/enums, search with regex special chars, sorting, pagination, stats, and upcoming interviews.
  - Caught and fixed ascending sort direction (`sort=appliedDate` / `createdAt` previously sorted descending), UTC date off-by-one display shift in `formatDate()`, empty `jobType` validation bypass, URL `?status=` query sync in `Applications.jsx`, Kanban >100 record pagination, and `localStorage` persistence for Settings.
- **What I Independently Reviewed or Verified:**
  - `[TODO: Add your observations from running 'cd server && npm test' and verifying the fixed behavior in the browser]`
- **Final Outcome:** Automated `npm test` integration suite passing (`4/4` test groups against MongoDB Atlas) with cleaner validation, date consistency, and build verification.

---

## Activity 5: Deployment & Final Submission Verification (Phase 8 — Optional / In Progress)

- **Development Objective:** `[TODO: Describe your Render + Vercel deployment and GitHub verification steps]`
- **Actual Prompt Used:** `[TODO: Paste the prompt or steps used during your final deployment/verification]`
- **How Code0 Assisted:** Prepared production CORS normalization, `client/vercel.json` SPA rewrites, `README.md`, and step-by-step Render/Vercel deployment documentation.
- **What I Independently Reviewed or Verified:** `[TODO: Confirm live Render /api/health URL, Vercel frontend URL, screenshot uploads, and public GitHub repository inspection]`
- **Final Outcome:** `[TODO: Fill in final live URLs and completion status]`
