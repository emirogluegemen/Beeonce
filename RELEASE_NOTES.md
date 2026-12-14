# Release v0.2 — SENG 383

## Mandatory scope

All previous v0.1 mandatory requirements **M1–M4** are preserved (login/roles, specialist linking, schedule, tasks). New functionality:

- **M5:** Dated specialist observations, author-only editing, persisted `edited` marker, adult-only access.
- **M6:** Authorized PDF/image upload, list, in-browser view/download, file-signature validation, max 5 MB, separate files and metadata, immediate revocation.
- **M7:** Weekly total and development-area completion percentages, including explicit empty-week display.
- **M8:** Role-specific parent/specialist weekly AI summaries, labelled output and source-record anchors; safe deterministic mock for CI; optional Gemini backend API.

## Quality gates and deliverables

- Jest + Supertest tests for protected new API routes; original v0.1 regression tests retained.
- Playwright three new critical flows, plus existing v0.1 browser tests.
- GitHub Actions on PR/push/manual dispatch; Node 22; mandatory `AI_MODE=mock` for CI.
- Enforced **40% Jest server-wide branch-coverage minimum** via `coverageThreshold`.
- Frontend unit tests and production build steps retained.
- Synthetic-only data, local SQLite and local protected files; no cloud deployment.

## Verification status

**Implemented and statically checked; full npm/Jest/Vitest/Playwright CI execution still required.** A dependency installation attempt in the build environment timed out due to package registry access. Do not claim the 40% coverage threshold was attained until the GitHub Actions run reports it.

## Configuration and migration

`npm install`, `cp .env.example server/.env`, `npm run seed`, `npm run dev`. Existing local v0.1 SQLite databases are schema-extended with new tables on startup. `npm run seed` is destructive for all demo records and files. Your `.env` needs `AI_MODE=mock` (default) unless configuring a live provider. The default keyless mode never sends records to an external service.

## Decisions beyond the minimum acceptance level

- All listed adults with current access can upload/read child documents; no per-document sharing.
- Only a specialist who authored an observation may edit it; parents can read but not edit.
- Empty completion denominators are represented as null and displayed “—”.
- Mock summarization uses factual counts; Gemini mode (optional) uses a single backend provider module.
