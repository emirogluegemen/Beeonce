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

**Jira board screenshot:** [Add screenshot path, e.g. `docs/img/jira-midterm.png`]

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

**Jira board screenshot:** ![Sprint 3 Jira Board](img/pmp4-jira.png)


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

**Jira board screenshot:** Pending final review.

| Epic | Planned for this point | Status |
|---|---|---|
| M1-M4 | Verify existing functionality and regression tests | In progress |
| M5-M8 | Complete remaining functionality and acceptance tests | In progress |

**Changes to the plan (if any):**

Final integration, end-to-end testing, bug fixing and release verification are planned for Sprint 4. The final status will be updated after testing.

---

## PMP-6. Retrospective

- **What worked well in using Jira:** Dividing the project into epics and smaller tasks helped us organize our work. Sprint planning made the release goals clearer, and the Jira board helped us track development and review activities.

- **What we would do differently:** We would set up Jira earlier, assign responsibilities and deadlines at the beginning, update task statuses regularly, and verify test results before marking tasks as completed.

This retrospective will be reviewed again after the final evaluation.


