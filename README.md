# LeadRadar frontend

Sales dashboard for LeadRadar: ranked leads with the evidence behind every score, live analysis runs, and the admin
configuration (services, signal questions, ideal customer profile, rules, scoring). Product spec: [SPEC.md](SPEC.md).
Backend, API and architecture: [LeadRadar-Orange/backend](https://github.com/LeadRadar-Orange/backend).

## Pages

Built for non-technical sales people: five items in the menu, one service at a time (the "You are selling"
switcher in the sidebar is the only place to pick one), every block a title and one plain sentence, the main
action pinned to the bottom of the page, one "Filters" dropdown instead of filter strips. Leads are
**Hot · contact now**, **Warm · nurture** or **Cold · watch**.

| Page         | Route            | What it is for                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home         | `/`              | How LeadRadar works in four steps, each linking to its page, and the service you are selling                                                                                                                                                                                                                                                                                                                     |
| Leads        | `/leads`         | Companies ranked for the selected service, Hot first, each with its Hook (why them, why this score); status cards, one Filters dropdown, rows still being analyzed shown first (`?run=<id>` after an analysis), "Get auto signals for this search"; `?view=matrix` is the Fit × Signals map                                                                                                                      |
| Companies    | `/companies`     | Everyone you might sell to: add, import CSV, find new companies (`?find=1`), tick and Analyze from the bottom bar; each row shows its lead status for the selected service and a Watch bell (admins can also pause a company's re-checks)                                                                                                                                                                        |
| Auto signals | `/auto-signals`  | Inbox of what the auto signals sent (an item opens in place: the quote and its source, why it matters, Correct / Wrong / Not relevant; `?open=<id>`), and the auto signals themselves. The editor is three steps: which companies (including "companies like my ideal customer", also new ones from the news), tell me when (one sentence per card, plus "A lead becomes Hot" and a hiring spike), how to notify |
| Dashboard    | `/dashboard`     | Today / This week / This month: companies analyzed, new Hot leads, signals found, auto signals sent, sent to HubSpot, outreach drafts, AI usage; recent analyses with live progress; what happened, day by day                                                                                                                                                                                                   |
| Company      | `/companies/:id` | The lead card: one score strip (priority, status, one sentence, the Hook, Fit / Signals / Blockers), what is happening by topic (open for quotes and Correct / Wrong / Not relevant), people to contact, notes, sources; Re-analyze · Send to HubSpot · Draft outreach in the bottom bar (both also start watching the company)                                                                                  |
| Accuracy     | `/quality`       | How often your team marks our signals as correct, what the checker rejected, AI usage today                                                                                                                                                                                                                                                                                                                      |
| Settings     | `/settings/…`    | Admins only: services, users, signal questions, ideal customer, rules, scoring                                                                                                                                                                                                                                                                                                                                   |

Old addresses redirect and keep their query string: `/home`, `/prospects` and `/leads/new` → `/leads`, `/accounts`,
`/accounts/discover` and `/companies/discover` → `/companies`, `/today`, `/activity` and `/runs` → `/dashboard`,
`/runs/:id` → `/leads?run=:id`, `/alerts` → `/auto-signals` (see `src/app/moved-routes.ts`).
The bell next to the theme switch shows unread auto signals everywhere; a click opens the item in the inbox.
Watch is the one switch a salesperson sees: watching a company also switches its re-checks on.

Fields the backend does not send yet (the notification's signal, the lead Hook, `auto_watched`, auto signals from
the news) are typed as optional in `src/api/extra.ts` and served by the mock; the app works the same without them.

**Signal temperature.** A signal's strength (`weak` / `moderate` / `strong`) is shown as Cold / Medium / Hot. What each
level means depends on the category (hiring: an internship is cold, a hiring drive is hot): the defaults come from
`GET /meta/temperature`, an admin can write a question's own rules on Signal questions, and the AI grades every quote
by them.

React 19 · Vite 8 · TypeScript · Tailwind 4 · shadcn (`base-nova`, Base UI) · TanStack Query · React Router ·
react-hook-form + zod · Orval · MSW · Vitest.

## Run it

```bash
npm ci
npm run dev:mock   # the whole API is served in the browser by the mock backend (src/testing), no server needed
npm run dev        # proxies /api to the backend (see below)
```

Demo accounts in mock mode (the backend's `lr seed` creates the same ones): `admin@leadradar.ai` / `admin12345!` and
`sales@leadradar.ai` / `sales12345!`.

`npm run dev` proxies `/api` to `https://api.leadradar.business`. To use another backend, e.g. a local
`docker compose up` of LeadRadar-Orange/backend, create `.env.development.local`:

```bash
API_PROXY_TARGET=http://localhost:8000
```

The proxy strips `Origin`/`Referer`, because the backend rejects cookie-authenticated writes from any origin other than
its public one. In production, serve `dist/` and `/api` from the same origin behind one reverse proxy (SPEC §1.5:
Caddy), with the backend's `APP_PUBLIC_ORIGIN` set to that origin.

Optional: `VITE_ORG_NAME=Orange Systems` shows the organisation under the logo.

## Docker

`make` lists every target. The image runs the production build with `vite preview`, which proxies `/api` the same
way as `npm run dev` (`API_PROXY_TARGET`, `Origin`/`Referer` stripped).

```bash
make up           # http://localhost:8080
make demo         # same image with the mock backend built in, no API needed
make docker-dev   # Vite with hot reload in a container, http://localhost:5173
make logs / make down
```

Settings go in `.env` (copy `.env.example`): `API_PROXY_TARGET` (a backend on the host:
`http://host.docker.internal:8000`), `WEB_PORT`, `VITE_ORG_NAME`. Ports are published on 127.0.0.1 only.

On the server, the host's Caddy sends `/api` straight to the backend and the rest to the container, so the backend
sees the real `Origin` (set its `APP_PUBLIC_ORIGIN` to `https://leadradar.example`):

```caddy
leadradar.example {
	handle /api/* {
		reverse_proxy 127.0.0.1:8000
	}
	handle {
		reverse_proxy 127.0.0.1:8080
	}
}
```

## Checks

```bash
npm run lint && npm run format:check && npm run typecheck && npm test && npm run build
```

CI runs the same, plus a check that the committed API client matches `openapi.json`.

## API client

The client is generated, never hand-written:

1. `npm run sync:api` copies `openapi.json` from a clone of LeadRadar-Orange/backend next to this repo (`../backend`, or pass
   a path: `npm run sync:api -- <dir>`).
2. `npm run gen:api` runs Orval: typed TanStack Query hooks and models in `src/api/generated`.

FastAPI leaves many fields untyped (`dict`, plain `str` for enums). `scripts/openapi-contract.ts` narrows them in
memory during generation to what the backend code returns, with a reference to the backend file for each patch.
`openapi.json` itself stays a verbatim copy. Two endpoints are read by hand: the run progress stream
(`src/api/run-events.ts`, SSE over POST with a polling fallback in `src/hooks/use-run-events.ts`) and the CSV export
(`src/api/leads-export.ts`, a download link).

Auth is the backend's httpOnly `lr_session` cookie; the app never sees a token. Errors follow the backend envelope
`{"error": {"code", "message", "details"}}` and surface as `ApiError` (`src/api/mutator.ts`).

## Layout

```
src/
  app/         router, providers, query client, app shell (composes features)
  api/         Orval output, fetch mutator, SSE reader, cache helpers
  components/  ui/ (shadcn primitives restyled to the design), common/ (TierBadge, ScoreBar, ReasonList, TrendChips,
               TemperatureBadge, WatchButton…), layout/ (sidebar, notification bell), search/ (the lead search form),
               filters/ (market and industry pickers)
  features/    one folder per screen group; features never import each other (ESLint enforces it)
               home/ (start page), prospects/ (Leads list, New search, map), alerts/ (Auto signals),
               accounts/ (Companies), discovery/ (Find new companies), today/ (Activity), company/, runs/, settings/
  hooks/       session, current service, labels, live run events
  lib/         formatting, UI copy (labels.ts), LinkedIn links, storage
  testing/     MSW mock backend (dev:mock and tests), Vitest setup
```

Design tokens live in `src/index.css` (Orange palette, Geist and Geist Mono). The UI is English; plain-language copy
is in `src/lib/labels.ts`, enum labels come from `GET /meta/labels`.
