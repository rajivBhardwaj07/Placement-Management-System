# Placement Management System — Project Context

## Purpose
Campus Placement Management System for a college Training & Placement Office (TPO).
Connects three roles around the recruitment lifecycle: students apply to drives,
companies post jobs and shortlist, TPO/Admin runs the process and tracks stats.

## Tech Stack
- DB: MongoDB + Mongoose
- Backend: Node.js + Express, JWT auth, bcrypt
- Frontend: React (Vite) + React Router + Tailwind + Axios, React Context for state
- Uploads: Multer → local /uploads (swappable via storageService)
- Email: Nodemailer (stubbed in dev — logs to console)
- Validation: express-validator (server), light client-side
- AI: backend-only via aiService wrapper. Default provider Anthropic Claude
  (claude-haiku-4-5-20251001). pdf-parse for resume text. All keys server-side.
- Charts: Recharts (full analytics)

## Roles
- Admin/TPO: full control — students, companies, drives, eligibility, analytics, announcements
- Student: own profile/resume, eligible drives, apply, track status, announcements
- Company/Recruiter: own profile, post drives, view applicants, update status
RBAC enforced via JWT middleware on every protected route.

## Architecture
- Layered server: routes → controllers (thin) → services (logic) → models
- Consistent response shape: { success, data, message }; centralized error handler
- Eligibility enforced server-side (never trust client)
- AI output cached on documents (parsedResume, resumeScore, aiMatchScore) — not recomputed
- AI guardrails: every output is human-reviewable, all LLM JSON validated, prompts
  sanitized against injection, graceful fallback to non-AI flow when AI disabled/fails

## Folder Map
- server/  — Express API (see server/CONTEXT.md)
- client/  — React app   (see client/CONTEXT.md)

## Data Models (see server/src/models/CONTEXT.md)
User, StudentProfile, Company, Drive, Application, Notification, Announcement.
Unique index {student, drive} on Application. Timestamps everywhere.

## Env Vars
Server: PORT, MONGO_URI, JWT_SECRET, JWT_EXPIRES, CLIENT_URL,
  AI_PROVIDER, ANTHROPIC_API_KEY, AI_MODEL, AI_ENABLED,
  SMTP_HOST/PORT/USER/PASS (optional in dev), STORAGE_DRIVER, UPLOAD_DIR
Client: VITE_API_BASE_URL
See server/.env.example and client/.env.example.

## Application Status Pipeline
Applied → Shortlisted → Interview → Selected / Rejected (updated by Company/Admin).

## Run
1. server: cp .env.example .env, npm i, npm run seed, npm run dev
2. client: cp .env.example .env, npm i, npm run dev
Seed creates a demo admin, students, companies, drives.

## Build Status — COMPLETE (all phases)
- [x] Phase 1: scaffold + context docs
- [x] Phase 2: auth/RBAC (JWT, bcrypt, forgot/reset)
- [x] Phase 3: models/seed (7 models, demo seed)
- [x] Phase 4: student profile + resume upload (pdf-parse)
- [x] Phase 5: company/drive CRUD + eligibility engine
- [x] Phase 6: applications/status pipeline/rounds
- [x] Phase 7: notifications + announcements
- [x] Phase 8: dashboards/analytics/CSV export
- [x] Phase 9: AI layer — aiService wrapper + all 10 features + guardrails
- [x] Phase 10: full React client (3 role portals) + routing + README

Verified end-to-end: seed, login, server-side eligibility filtering/blocking,
apply + dedupe, status pipeline + notifications, analytics, CSV export, client build.
AI degrades gracefully when no key is set (client hides AI UI via /ai/status).
