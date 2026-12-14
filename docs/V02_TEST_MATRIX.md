# Release v0.2 — Three critical E2E flows and API coverage matrix

| Scenario | Mandatory features | Steps | Expected result |
|---|---|---|---|
| **Flow 1: Observation collaboration** | M1, M2, M5 | Login as teacher; create dated observation; edit it; login as parent; login as child | Teacher-created observation displayed with Edited flag for teacher and parent; child's browser and direct API request cannot see it |
| **Flow 2: File access and revocation** | M2, M6 | Parent links doctor; uploads valid synthetic PDF; doctor downloads file; parent unlinks doctor; old doctor JWT attempts listing | Download works while linked; permission immediately revoked after unlink; no per-document sharing |
| **Flow 3: Completion → stats → AI** | M1, M4, M7, M8 | Parent assigns task; child marks done; parent sees completed status, week rate and AI-generated summary with link to task; teacher sees specialist summary; child requests AI via API | Correct completion and sourced summaries; different role-specific summary; no child AI access |

API/unit tests in `server/tests/v02.test.js` additionally exercise validation (bad dates, invalid area, invalid file signature, filename traversal, too-large uploads), cross-family denial, document byte retrieval, author-only edit, empty stats week, and mock AI provenance. The older v0.1 test suites remain as regression coverage. CI enforces at least 40% branch coverage, but **the measured result must be confirmed in Actions**.

The three new flows are written for Playwright Chromium and intentionally avoid live LLM calls (`AI_MODE=mock`). Test data is reset by the E2E global setup. Do not run against real-person records.
