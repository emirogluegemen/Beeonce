# Project Management Plan (PMP)

> Beeonce — SENG 383 Software Project III, Fall 2026  
> Maintain this file at `docs/PMP.md`. Store Jira screenshots in `docs/img/`.
> Update this document to reflect verified Jira and GitHub activity before submission.

| Section | Content | Required by |
|---|---|---|
| PMP-1 | Project, Jira setup, team and roles | Week 6 |
| PMP-2 | Work packages (epics) and sprint plan | Week 6 |
| PMP-3 | Progress review: mid-term (v0.1) | Mid-term evaluation (Week 8 / 9) |
| PMP-4 | Progress review: v0.2 | Week 10 |
| PMP-5 | Progress review: final (v1.0) | Final evaluation |
| PMP-6 | Retrospective | Final evaluation |

---

## PMP-1. Project and Team

### Project and Jira Setup

**Project in one sentence:** Beeonce is a web-based child development platform that connects parents, children, and linked specialists through shared schedules, tasks, and role-based access to information.  
**Jira project key:** SCRUM  
**Jira board link:** (https://nehircelenk02.atlassian.net/jira/software/projects/SCRUM/boards/1)  
**GitHub repository:** Beeonce — https://github.com/emirogluegemen/Beeonce

### Team and Roles

| Name | Jira / GitHub username | Role |
|---|---|---|
| Nehir Çelenk| ncelenk | Developer |
| Ahmet Vedat Uygun| avuygun55 | PM |
| Egemen Aslan Emiroğlu | emirogluegemen | Tester |


---

## PMP-2. Plan

### Work Packages (Epics)

> Number of tasks reflects the Jira tasks prepared so far. Confirm epic owners and planned sprints with the team. The remaining modules should be planned as their Jira tasks are defined.

| Epic | Owner | Number of tasks | Planned sprint(s) |
|---|---|---:|---|
| M1 – Login and Roles | Nehir | 4 | Sprint 2 |
| M2 – Linking Specialists | Nehir | 4 | Sprint 2 |
| M3 – Weekly Schedule | Ahmet |4 | Sprint 2 |
| M4 – Tasks | Ahmet | 4 | Sprint 2 |
| M5 – Specialist Entries | Egemen| 4 | Sprint 3|
| M6 – Documents | Egemen | 4 | Sprint 3 |
| M7-Weekly Statistics | Nehir | 4 |Sprint 3 |
| M8-Role based AI Summary | Ahmet | 4 | Sprint 3 |

### Sprint Plan

> The table below follows the instructor's template. Match sprint names and dates to the actual Jira setup before submitting. Jira currently shows a Sprint 0 and a Sprint 1; do not confuse those board labels with the template's numbered release phases.

| Sprint | Weeks | Sprint goal | Ends with |
|---|---|---|---|
| Sprint 1 | 3-6 | Establish the project foundation and walking skeleton | Walking skeleton (v0.0), Week 6 |
| Sprint 2 |7-9 | Deliver M1–M4: authentication, specialist linking, weekly schedule, and tasks | Release v0.1, mid-term |
| Sprint 3 | 10 | Implement M5–M8, complete three critical E2E tests and reach 40% branch coverage | Release v0.2, Week 10 |
| Sprint 4 | 11-12 | Integrate, test, and finalize the application | Release v1.0, final |

The sprint weeks represent the planned academic schedule. Jira records were updated retrospectively.

## PMP-3. Progress Review: Mid-term (v0.1)


**Jira progress evidence (retrospective):**

![M1-M4 Completion Status](img/pmp3.png)

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M1 – Login and Roles | Email/password login and role-specific access | Done
| M2 – Linking Specialists | Link/unlink specialists and enforce API access restrictions | Done|
| M3 – Weekly Schedule | Add events and display a weekly view | Done |
| M4 – Tasks | Assign tasks, mark completion, and view status | Done |

**Changes to the plan (if any):** The Jira structure was reorganized retrospectively to represent the completed development activites more clearly. Epics and tasks were grouped according to the planned release phases.

**Release verification:** M1-M4 are reported as completed by team.Independent verification of the release tag and CI results are pending.

---

## PMP-4. Progress Review: v0.2

**Jira board screenshot:** ![Sprint 3 Jira Board](img/pmp4.png)


![Sprint 3 Jira Board](docs/img/pmp4-jira.png)

| Epic | Planned for this point | Status |
|---|---|---|
| M5 | Specialist observations, editing and access control | In progress |
| M6 | Document upload, listing and download | In progress |
| M7 | Weekly statistics and completion rates | In progress |
| M8 | Role-based AI summaries and mock mode | In progress |

### Sprint 3 Progress

| Status | Number of tasks | Percentage |
|---|---:|---:|
| In Progress | 10 | 47.6% |
| In Review | 11 | 52.4% |
| Done | 0 | 0% |
| Total | 21 | 100% |

**Changes to the plan (if any):**

Additional time is required for code review, integration testing and release verification. Jira was reorganized to reflect the current project status. End-to-end test results and branch coverage still need to be verified.

---


## PMP-5. Progress Review: Final (v1.0)

**Final Jira progress evidence:**

![Final M1-M8 Completion Status](img/pmp5.png)

| Epic | Delivered functionality | Jira status |
|---|---|---|
| M1 | Login and role-based access | Done |
| M2 | Linking specialists and access control | Done |
| M3 | Weekly schedule management | Done |
| M4 | Task assignment and completion | Done |
| M5 | Specialist observations and editing | Done |
| M6 | Document upload, download and access control | Done |
| M7 | Weekly completion statistics | Done |
| M8 | Role-based AI summaries, source records and feedback | Done |

### Testing and Quality Results

| Metric | Result |
|---|---:|
| Backend automated tests | 31/31 passed |
| Frontend automated tests | 6/6 passed |
| End-to-end tests | 7/7 passed |
| Total automated tests | 44/44 passed |
| Backend branch coverage (local run) | 81.20% |
| Required final branch coverage | 60% |
| GitHub Actions | Success |

The updated CI workflow successfully completed on 17 December 2026 (commit de540fc). The AI summary functionality was tested in mock mode; live Gemini API execution has not been independently verified.

### Changes to the Plan

During final verification, we identified problems in the E2E test synchronization and selectors. We corrected these issues and successfully reran the CI workflow.

We also identified a missing AI feedback requirement and implemented the Helpful and Incorrect controls, database persistence, authorization checks, and automated tests.

### Final Release Status

The implementation of M1–M8 and automated verification are complete on the feature branch. Final integration into the main branch, release tagging and demo preparation are pending.

---

## PMP-6. Retrospective

### What worked well in using Jira?

- Dividing the project into eight epics helped us organize the development work.
- Assigning tasks to team members made responsibilities clearer.
- Jira helped us track development, review and testing activities.
- GitHub Actions helped us identify test failures before the final release.

### What would we do differently?

- Update Jira task statuses more regularly throughout development.
- Assign due dates and responsibilities earlier.
- Review the SRS acceptance criteria before considering implementation complete.
- Run integration and E2E tests earlier instead of leaving them until the final stage.
- Keep the release branch and main branch synchronized during development.
