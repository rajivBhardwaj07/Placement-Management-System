# Placement Management System (MERN + AI)

A campus **Placement Management System** for a college Training & Placement Office (TPO).
Connects three roles around the recruitment lifecycle: **students** apply to drives,
**companies/recruiters** post jobs and shortlist candidates, and the **TPO/Admin** runs the
process and tracks placement statistics. Includes an optional, fully guard-railed **AI layer**
(Anthropic Claude by default) for resume parsing/scoring, drive recommendations, applicant
ranking, JD generation, interview prep, skill-gap analysis, cover letters, a chatbot, and
natural-language analytics.

> Architecture, env vars, and folder map: see [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).
> Each major folder has its own `CONTEXT.md` for zero-context onboarding.

## Tech Stack
- **DB:** MongoDB + Mongoose
- **Backend:** Node.js + Express, JWT auth, bcrypt, express-validator, Multer, Nodemailer
- **Frontend:** React (Vite) + React Router + Tailwind CSS + Axios + Recharts (React Context for state)
- **AI:** backend-only `aiService` wrapper (Anthropic Claude `claude-haiku-4-5`, OpenAI-swappable via env)

## Scope (as configured)
- 3-role system with a company self-service portal · React Context state
- Email **stubbed** in dev (logs to console) · file storage **local `/uploads`** (swappable)
- **Full** analytics (Recharts) · **all 10** AI features behind the wrapper

## Prerequisites
- Node.js 18+ and npm
- A running MongoDB (local `mongodb://127.0.0.1:27017` or Atlas URI)
- (Optional) An `ANTHROPIC_API_KEY` to enable AI features — everything works without it

## Setup & Run

### 1. Server
```bash
cd server
cp .env.example .env          # then edit: set JWT_SECRET, MONGO_URI, (optional) ANTHROPIC_API_KEY
npm install
npm run seed                  # creates demo admin, students, companies, drives
npm run dev                   # http://localhost:5000
```

### 2. Client
```bash
cd client
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173 (proxies /api to the server)
```

Open http://localhost:5173.

## Demo Logins (after `npm run seed`)
| Role    | Email                     | Password     |
| ------- | ------------------------- | ------------ |
| Admin   | admin@placement.local     | Admin@123    |
| Company | hr@acme.com               | Company@123  |
| Student | student1@college.edu      | Student@123  |

## Enabling AI
AI is **off by default** (no key). To enable, set in `server/.env`:
```
AI_ENABLED=true
AI_PROVIDER=anthropic
AI_MODEL=claude-haiku-4-5-20251001
ANTHROPIC_API_KEY=sk-ant-...
```
Restart the server. To use OpenAI instead, set `AI_PROVIDER=openai`, `OPENAI_API_KEY=...`,
`OPENAI_MODEL=gpt-4o-mini`. The client auto-detects via `GET /api/ai/status` and hides AI UI
when disabled. **Guardrails:** every AI output is advisory and human-reviewed, all LLM JSON is
validated, user text is sanitized against prompt injection, and any failure degrades to the
non-AI flow.

## Key Features
- **Auth & RBAC** — register/login, JWT, bcrypt, forgot/reset password, per-route role guards
- **Student** — profile + resume (PDF) upload, eligible-only drive list, apply, status timeline
- **Eligibility engine** — server-side filtering on CGPA/backlogs/branch/batch (client never trusted)
- **Applications** — one-per-{student,drive}, pipeline `Applied → Shortlisted → Interview → Selected/Rejected`, rounds
- **Company/TPO** — company + drive CRUD, applicant management, status updates
- **Notifications & announcements** — in-app + email (stubbed), targeted by branch/batch
- **Analytics** — TPO dashboard (placed/unplaced, branch-wise %, package distribution), CSV export
- **AI** (optional) — the 10 features listed above

## API Overview
RESTful, grouped by resource under `/api`: `auth`, `students`, `companies`, `drives`,
`applications`, `notifications`, `announcements`, `admin`, `ai`. Consistent response shape
`{ success, data, message }`, centralized error handling, pagination + filtering on list endpoints.

## Project Structure
```
server/   Express API (models, controllers, services, routes, middleware)  → server/CONTEXT.md
client/   React app (api, context, layouts, components, features)           → client/CONTEXT.md
PROJECT_CONTEXT.md   architecture, env vars, build status
```

## Notes
- This is a dev-oriented build: email and file storage use local stubs behind clean
  abstractions (`email.service.js`, `storage.service.js`) so they can swap to SMTP/S3/Cloudinary.
- Never commit `.env`. `.env.example` files document every variable.
