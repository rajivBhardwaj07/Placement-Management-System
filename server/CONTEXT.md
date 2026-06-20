# server/ — Context

Express + Mongoose API for the Placement Management System.

## Layout (src/)
- `server.js` — entry: connect DB, listen, graceful shutdown
- `app.js` — express app, middleware, mounts `/api` + `/uploads`, error handler last
- `config/` — `env.js` (validated env, import this not process.env), `db.js` (mongo connect)
- `models/` — Mongoose schemas (see models/CONTEXT.md)
- `controllers/` — thin HTTP handlers; parse req, call services, send response
- `services/` — business logic: `ai/`, `eligibility`, `analytics`, `email`, `storage`
- `routes/` — one router per resource, mounted in `routes/index.js`
- `middleware/` — `auth` (JWT verify), `rbac` (requireRole), `validate` (express-validator),
  `upload` (multer), `errorHandler`
- `validators/` — express-validator chains per resource
- `utils/` — `apiResponse` ({success,data,message}), `asyncHandler`, `ApiError`, `logger`
- `seed/seed.js` — demo admin/students/companies/drives

## Conventions
- All responses: `{ success, data, message }` via utils/apiResponse helpers
- Throw `ApiError.badRequest(...)` etc.; central errorHandler formats them
- Wrap async handlers in `asyncHandler`
- Every protected route: `auth` then `rbac(requireRole('admin'|'student'|'company'))`
- List endpoints: pagination (`?page&limit`) + filtering; use `paginated()` helper
- Eligibility checked server-side in eligibility.service — never trust client

## Auth
JWT access token (Bearer). Payload: { id, role }. `req.user` set by auth middleware,
then `req.profile`-style lookups in controllers as needed.

## AI
All AI behind `services/ai/aiService.js`. Provider chosen by env (anthropic default).
Outputs validated/parsed; failures degrade to non-AI flow. Keys server-side only.

## Build status
Phase 1 done (scaffold/config/utils/error handling). Routes mounted in routes/index.js
are filled per phase.
