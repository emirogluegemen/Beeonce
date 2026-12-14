# Development Hub — SENG 383 Release v0.2 (M1–M8)

Full-stack, local-only **synthetic-data** demonstration of the *AI-Assisted Child Development Platform*. This v0.2 release extends the earlier M1–M4 project without replacing its user accounts, screens, or routes.

## Required stack

- Node.js **22.13+** (Node's built-in `node:sqlite` is required; tested at the syntax/SQLite level with Node 22.16)
- React 18 + Vite 6, Express 4, built-in SQLite, JWT authentication
- Jest + Supertest, Vitest, Playwright (Chromium), GitHub Actions
- Gemini API **or** deterministic mock mode for AI summaries (mock is the default)
- Local machine only, no Docker/cloud deployment; **never use real children's data**.

## Get running

Extract this ZIP. Open the directory containing this README and `package.json` in VS Code.

**Windows PowerShell** (use `.cmd` if script execution is disabled):

```powershell
npm.cmd install
Copy-Item .env.example server/.env
npm.cmd run seed
npm.cmd run dev
```

**macOS / Linux**:

```bash
npm install
cp .env.example server/.env
npm run seed
npm run dev
```

Open **http://127.0.0.1:5173**. Express serves the API on `http://127.0.0.1:3001` and Vite proxies `/api` requests to it. No external service is required in mock AI mode.

The seed command **deletes existing local demo data and uploaded demo files**. It must never be used on real records.

### Fictional accounts

All passwords: `Demo1234!`

| Account | Role | Scope |
|---|---|---|
| `parent@demo.test` | parent | Owns fictional Deniz |
| `child@demo.test` | child | Only their tasks and schedule |
| `teacher@demo.test` | specialist | Initially linked to Deniz |
| `doctor@demo.test` | specialist | Initially unlinked; use to test link/revocation |
| `otherparent@demo.test` | parent | Separate fictional family |
| `otherchild@demo.test` | child | Separate fictional child |

## Mandatory requirement coverage

| ID | Release | User-visible functionality |
|---|---|---|
| M1 | v0.1 | Account-based email/password login; separate parent, specialist and child screens |
| M2 | v0.1 | Parent link/unlink a registered specialist by email; permissions validated on every API request |
| M3 | v0.1 | Parent and linked specialist add schedule events; weekly event list for all permitted roles |
| M4 | v0.1 | Parent and linked specialist assign tasks; child marks done; assigner views status |
| M5 | **v0.2** | Linked specialist adds dated observations, edits own entries, edited entries visibly marked; child has no access |
| M6 | **v0.2** | Parent and linked specialists upload, list, view and download PDF/JPEG/PNG/GIF/WebP files (5 MB maximum); child excluded |
| M7 | **v0.2** | Selected Monday-start week: completed/total task counts and completion rate, overall and by 5 development areas |
| M8 | **v0.2** | Separate parent/specialist weekly prompts, labelled “AI-generated”, linked source records, offline deterministic mock |

### Weekly completion definition (implementation decision)

Tasks whose `due_at` belongs to the selected **UTC Monday–Sunday week** form the denominator. Tasks currently marked completed form the numerator. Each percentage is rounded to the nearest integer. Areas/weeks with no due tasks show **—** (null), not misleading 0%. The percentage updates as task status changes. This rule is explicitly a design choice because the assignment does not define a formula.

### Document design (implementation decision)

The UI posts raw file bytes to the authenticated binary upload endpoint with `X-File-Name: encodeURIComponent(filename)`; **this is not a multipart/form-data endpoint**. The backend checks file signatures, generates a safe UUID filename, stores it under `server/data/uploads/` and stores metadata in SQLite. All downloads go through an authorized route. Do **not** commit the SQLite database or uploads.

### AI provider

`server/.env` defaults to `AI_MODE=mock`. The mock returns a deterministic, reader-role-specific, factual count-based summary with links to the exact current records. This is the mode used by tests and CI.

Optional: for a live Gemini call on your own machine, change the following in `server/.env`:

```ini
AI_MODE=gemini
GEMINI_API_KEY=YOUR_OWN_KEY
GEMINI_MODEL=gemini-2.5-flash
```

The key remains **server-side**. Never commit `.env`. Only data the requesting parent or linked specialist is authorized to read is passed to the provider; children cannot access the summary. The output is **informational only**, not a diagnosis, treatment suggestion or automatic decision. Availability of any live model/account and live behavior were not verified in this offline environment.

## Run tests

```bash
npm run test -w server          # Jest/Supertest API + unit tests
npm run test -w client          # Vitest component/utility tests
npm run test:coverage          # Jest branch threshold >= 40% + Vitest coverage
npm run build                  # Vite production build
npx playwright install chromium
npm run test:e2e               # Existing v0.1 and THREE new v0.2 critical flows
```

**Important:** E2E global setup automatically invokes `npm run seed` and resets your fictional local database. Run it only when you are comfortable losing local demo records.

Three new critical Playwright scenarios in `e2e/release-v02.spec.js`:

1. **M1 + M2 + M5:** Specialist logs in, creates/edits an observation, parent sees the edit flag, child blocked.
2. **M2 + M6:** Parent links a specialist, uploads a PDF, specialist downloads it; unlink immediately revokes access.
3. **M1 + M4 + M7 + M8:** Child completes a task, parent views updated statistics and source-linked AI summary; specialist sees a differently worded summary; child blocked.

Jest's global **branch coverage threshold is 40%**, enforced in `server/package.json`. The GitHub workflow `.github/workflows/ci.yml` runs the tests, build and browser scenarios on pushes/PRs and can be manually dispatched. CI is required to **actually pass and report >=40%**, not merely contain a threshold. The included code has not been fully run through npm/Playwright in this offline build environment; run CI before accepting the release.

## Project layout

```text
client/src/components/             # M1–M8 UI, including new boards
server/src/app.js                  # M1–M4 routes and API bootstrap
server/src/v02-routes.js           # M5–M8 protected API routes
server/src/ai.js                   # mock/Gemini single backend module
server/src/db.js                   # SQLite schema, automatically expands on v0.1 DB
server/src/fixtures.js             # fictional seed records
server/tests/api.test.js           # v0.1 regression tests
server/tests/v02.test.js           # v0.2 API & permissions tests
client/tests/                      # Vitest tests
e2e/release-v01.spec.js            # existing M1–M4 browser tests
e2e/release-v02.spec.js            # 3 new critical flows
.github/workflows/ci.yml           # GitHub Actions
```

## Team workflow and academic policies

- Open a feature branch and create a reviewed pull request; never force-push over teammates' work.
- Keep Jira issues current and meet with SENG 440 QA collaborators each week; commit notes.
- Tag `v0.2` **only when** tests and branch-coverage checks pass on the team repository.
- The assignment's separate *Term Project – Student Guide* controls precise repository folders, filenames and team presentation conventions; confirm them before submission.
- Declare AI-assisted code use in the final report and ensure every team member can explain the code they maintain.

See `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/QA_HANDOFF.md`, `docs/TEST_PLAN.md`, `RELEASE_NOTES.md`, and `docs/V02_TEST_MATRIX.md`.
