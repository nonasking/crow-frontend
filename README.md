# crow-frontend

Personal expense tracking app built with Next.js. Connects to [crow-backend](../crow-backend) to browse, filter, and manage card payment expenses, with budget tracking and data visualizations.

## Features

- **Expense management** — create, edit, and delete expenses with inline modals
- **Filtering & sorting** — filter by date range, category, subcategory, payment method, and amount; select or clear every category, subcategory or payment method at once; sort by any column
- **Budget tracking** — daily budget allocation with remaining budget and usage percentage
- **Charts** — category breakdown (pie) and monthly trend (bar) powered by Recharts, aggregated server-side over every expense that matches the current filters (`GET /expenses/expenses/breakdown/`), not just the rows on the current table page
- **JWT authentication** — login/logout with tokens stored in HttpOnly cookies via a Next.js API proxy; no tokens in `localStorage`. When the backend answers `401`, the proxy trades the refresh-token cookie for a new access token once (`POST /auth/refresh/`), updates the cookie and replays the request, so a login lasts the refresh token's 7 days instead of the access token's 24 hours. Logging out revokes the refresh token on the backend (blacklist) before the cookies are cleared, and the cookie-setting route only accepts `application/json` so a cross-site form can't plant someone else's tokens (login CSRF)
- **Route protection** — `AuthGuard` wraps all pages and redirects unauthenticated users to `/login`

## Tech Stack

| Category | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19 + Tailwind CSS v4 |
| Language | TypeScript 5 |
| State | TanStack React Query v5 (expense and budget data) + Zustand v5 (expense filters/sort/page, auth) |
| Charts | Recharts v3 |
| Font | Geist (sans + mono) |
| Compiler | React Compiler (babel plugin) |
| Linting | ESLint 9 + eslint-config-next |
| Testing | Vitest 3 |

---

## Architecture

The browser never talks to crow-backend directly and never sees a JWT. Every request goes through the catch-all route handler, which reads the token from an HttpOnly cookie and injects the `Authorization` header server-side.

```mermaid
flowchart TB
    subgraph browser["Browser"]
        pages["App Router pages<br/>/ (dashboard) · /budget · /login"]
        rq["React Query<br/>expense · budget queries"]
        zs["Zustand<br/>useStore · useAuthStore"]
        pages --> rq
        pages --> zs
    end

    subgraph next["Next.js server"]
        proxy["Catch-all proxy<br/>app/api/[...path]/route.ts"]
        cookie["Auth cookie routes<br/>set-cookie · clear-cookie"]
        jar[("HttpOnly cookies<br/>access_token · refresh_token")]
        cookie -- "writes / clears" --> jar
        jar -- "read server-side" --> proxy
    end

    api["crow-backend<br/>Django REST API"]

    rq -- "fetch /api/*" --> proxy
    zs -- "fetch /api/*" --> proxy
    zs -- "POST /api/auth/set-cookie" --> cookie
    proxy -- "Authorization: Bearer &lt;token&gt;<br/>injected server-side" --> api
    api -- "JSON (502 if unreachable)" --> proxy
    proxy -- "JSON" --> browser

    classDef highlight fill:#c9a96e,stroke:#8a7040,color:#1a1a1a;
    class proxy,jar highlight;
```

Tokens live only in HttpOnly cookies, so client-side JavaScript — and therefore any XSS payload — cannot read them. The only client-visible auth state is the `isAuthenticated` boolean in Zustand.

---

## Getting Started

### Prerequisites

- Node.js 20+
- crow-backend running (see [crow-backend README](../crow-backend/README.md))

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create `.env.local` in the project root:

```env
BACKEND_URL=http://localhost:8000
```

> All `/api/*` requests are proxied to `BACKEND_URL` by the Next.js catch-all route handler at `app/api/[...path]/route.ts`. The default falls back to `http://localhost:8000` if the variable is not set.

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You will be redirected to `/login` if not authenticated.

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |

---

## Testing

Tests run on [Vitest](https://vitest.dev) in a plain Node environment — no DOM, no dev server, and no backend required.

CI (`.github/workflows/ci.yml`) runs lint, type check, tests, a production build and `npm audit --omit=dev` on every push and pull request to `main` / `develop`.

```bash
npm run test          # single run
npm run test:watch    # watch mode
npx vitest run lib    # only the lib/ suites
```

The suite covers the pure logic behind the app rather than rendered markup:

| Suite | Covers |
|---|---|
| `lib/__tests__/proxy.test.ts` | Proxy internals — the `NO_AUTH_PATHS` allowlist, `Authorization` header injection, backend URL building, and the error paths (upstream status passthrough, `204`, `502` when the backend is unreachable), plus the one-shot access refresh on `401` (body replayed, cookie callback, no refresh for login or without a refresh token, no loop) with `fetch` mocked |
| `lib/__tests__/expenseFilters.test.ts` | Filter/query logic — date-range correction, quick date presets (today, this week Mon–Sun across month/year ends, this month, last month), select-all toggling for category/subcategory/payment-method chips, dropping subcategories that no longer belong to the selected categories (all of them once no category is left), query-string building, sort direction toggling |
| `store/__tests__/useStore.test.ts` | Expense query state — pagination and sort transitions, filter resets, search debounce (the input updates at once, the query and page only after typing stops; a reset cancels a pending search), batched filter updates |
| `lib/__tests__/expensesApi.test.ts` | Expense API calls — list/summary/breakdown query strings (the summary sends every list filter plus the budget year/month, the breakdown drops page/ordering), `ApiError` on a failed create, per-id delete fan-out and partial-failure reporting |
| `lib/__tests__/expenseQueries.test.ts` | React Query keys — an expense change invalidates the list, summary and charts (not the choice lists), a budget change invalidates only the summaries, and different filters/page/sort give different keys |
| `lib/__tests__/apiClient.test.ts` | `apiFetch` / `ApiError` / `formatApiError` — JSON body and headers, `204`, error status and body kept on the thrown error (including non-JSON bodies), and server validation messages flattened for display |
| `lib/__tests__/comboboxFilter.test.ts` | Combobox matching — prefix matches before substring matches, label or value (case-insensitive), exact-match lookup |
| `lib/__tests__/chartUtils.test.ts` | Chart color cycling and KRW formatters |

The proxy and filter logic used to live inline in the route handler and the store. They were extracted into `lib/proxy.ts` and `lib/expenseFilters.ts` so they can be tested without booting Next.js; the route handler and query hooks are thin callers of those helpers.

---

## Project Structure

```
crow-frontend/
├── app/
│   ├── api/
│   │   ├── [...path]/route.ts   # Catch-all proxy → crow-backend
│   │   └── auth/
│   │       ├── set-cookie/      # Stores JWT in HttpOnly cookies
│   │       └── clear-cookie/    # Clears cookies on logout
│   ├── login/page.tsx           # Login page (public)
│   ├── budget/page.tsx          # Budget management (protected)
│   ├── page.tsx                 # Main dashboard (protected)
│   ├── layout.tsx               # Root layout + AuthGuard
│   └── globals.css
├── components/
│   ├── auth/AuthGuard.tsx       # Route protection wrapper
│   ├── layout/AppHeader.tsx     # Shared top bar: logo, page tabs, user, logout
│   ├── common/
│   │   ├── Combobox.tsx
│   │   ├── LoadingIndicator.tsx
│   │   ├── Pagination.tsx
│   │   └── RowSelection.tsx     # Row selection hook + checkbox
│   ├── charts/
│   │   ├── CategoryPieChart.tsx
│   │   └── MonthlyBarChart.tsx
│   ├── filters/FilterPanel.tsx  # Sidebar filter controls
│   ├── table/
│   │   ├── ExpenseTable.tsx     # Main data table
│   │   ├── ExpenseFormModal.tsx # Create / edit expense modal
│   │   └── DeleteToast.tsx      # Delete confirmation
│   └── ui/StatsCards.tsx        # Summary stats bar
├── store/
│   ├── useStore.ts              # Expense filters, pagination, sorting (query state only)
│   ├── useAuthStore.ts          # Auth state, login/logout
│   └── __tests__/               # Store transition tests
├── types/index.ts               # Shared TypeScript types
├── lib/
│   ├── proxy.ts                 # Proxy logic: auth allowlist, header injection, fallbacks
│   ├── expenseFilters.ts        # Date-range correction, date presets, select-all, query-string building, sorting
│   ├── chartUtils.ts            # Chart colors and KRW formatters
│   ├── api/client.ts            # apiFetch + ApiError (status and body kept for the UI)
│   ├── api/expenses.ts          # Expense API calls
│   ├── api/budget.ts            # Budget API calls
│   ├── queries/expenseQueries.ts # React Query hooks for expenses (list, summary, breakdown, options, mutations)
│   ├── queries/budgetQueries.ts # React Query hooks for budgets
│   └── __tests__/               # Unit tests for the above
├── vitest.config.ts
└── next.config.ts
```

---

## API Integration

The frontend never calls crow-backend directly. All requests go through the Next.js route handler at `app/api/[...path]/route.ts`, which:

1. Reads the `access_token` from the HttpOnly cookie
2. Attaches `Authorization: Bearer <token>` to the forwarded request — unless the path is on the `NO_AUTH_PATHS` allowlist (`auth/login/`), which must be called without a token
3. Proxies the request to `BACKEND_URL` and returns the response, passing upstream error statuses through unchanged and answering `502 Backend unreachable` if the backend cannot be reached

This keeps JWT tokens out of client-side JavaScript entirely. The handler itself is a thin wrapper — the decisions above live in `lib/proxy.ts` and are unit-tested.

### Auth flow

```
Browser → POST /api/auth/login/   (proxy, no token attached)
        → POST /api/auth/set-cookie/  (stores access + refresh in HttpOnly cookies)
        ← isAuthenticated: true in Zustand

Browser → GET  /api/expenses/expenses/  (proxy, token injected server-side)
        ← expense data

Browser → POST /api/auth/logout/        (proxy)
        → POST /api/auth/clear-cookie/  (deletes cookies)
        ← isAuthenticated: false in Zustand, redirect to /login
```

### State management

Server data lives in React Query; Zustand holds only what the user is looking at.

| Where | Responsibilities |
|---|---|
| `lib/queries/expenseQueries.ts` | Expense list, summary, chart breakdown and choice lists, keyed by the current filters/sort/page. Create, update and delete invalidate every `["expenses"]` query (the choice lists use a separate key) |
| `lib/queries/budgetQueries.ts` | Budget list and mutations. A budget change also invalidates the expense summaries, since they show the budget |
| `useStore` | Expense filters, pagination, sorting |
| `useAuthStore` | Current user, `login()`, `logout()`, `fetchMe()` (session restore on page load) |

Filters default to the current month's date range on initial load. Changing a filter changes the query keys, so the list, summary and charts re-fetch with the same conditions; a response for an older key never overwrites a newer one. Search input is debounced (300 ms) before it reaches the query.

---

## Deployment

### Vercel (recommended)

1. Push to GitHub and import the repository on [vercel.com](https://vercel.com)
2. Set the environment variable `BACKEND_URL` to your production backend URL
3. Deploy — Vercel handles the Next.js build automatically

### Self-hosted

```bash
npm run build
npm run start          # serves on port 3000 by default
```

Set `BACKEND_URL` and ensure the backend is reachable from the server running Next.js.
