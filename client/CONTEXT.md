# client/ — Context

React (Vite) SPA for the Placement Management System.

## Layout (src/)
- `main.jsx` — root: BrowserRouter + AuthProvider + Toaster
- `App.jsx` — route table; role-based protected routes + layouts
- `api/` — `client.js` (axios instance: attaches JWT, unwraps {success,data,message},
  auto-logout on 401) + per-resource API modules (auth.api.js, drives.api.js, …)
- `context/` — `AuthContext` (user+token in localStorage), `NotificationContext`
- `routes/` — `ProtectedRoute` (auth + role guard), HOME_BY_ROLE map
- `layouts/` — AdminLayout / StudentLayout / CompanyLayout (sidebar + topbar)
- `components/` — reusable: Table, Modal, Card, StatusBadge, Spinner, EmptyState,
  Pagination, FileInput, charts
- `features/` — feature-sliced UI: auth, students, companies, drives, applications,
  announcements, dashboard, ai. Each holds its pages + components.
- `hooks/`, `utils/`

## Conventions
- API calls go through `api/*.api.js` modules, never axios directly in components
- Toasts via react-hot-toast for success/error feedback
- Tailwind utility classes; shared component classes in index.css (.btn, .input, .card…)
- Token in localStorage key `pms_token`, user in `pms_user`
- Charts via Recharts

## Auth flow
Login/register → AuthContext stores token+user → ProtectedRoute gates by role →
HOME_BY_ROLE routes each role to its dashboard.

## Dev
Vite proxies /api and /uploads to http://localhost:5000 (see vite.config.js).

## Build status
Phase 1 done (scaffold, axios, AuthContext, ProtectedRoute). Pages added per phase.
