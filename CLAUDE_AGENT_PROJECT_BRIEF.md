# Claude Agent Project Brief

**Project:** Web + Android application with Supabase backend, full test automation, security review, load testing, and CI/CD reporting
**Audience:** Claude agent (e.g., Claude Code) working autonomously inside a Git repository
**Status:** Requirements captured. **App idea not yet provided** (see Section 2).

---

## 0. How to Use This Document

1. Read the whole brief before writing any code.
2. Do **not** invent the app idea. Section 2 lists what is still unknown. Ask the human, or build only the idea-independent scaffolding (Phases 0, 1, 5, 6) until the idea arrives.
3. Work phase by phase. Finish each phase's **Definition of Done** before moving on.
4. Record every assumption you make in `docs/ASSUMPTIONS.md`.
5. Never commit secrets. Never run destructive tests against production data.

---

## 1. Customer Requirements (Source of Truth)

### 1.1 Product requirements

| # | Requirement | Notes |
|---|---|---|
| P1 | Web application | Must be a **static frontend** so it can be hosted on GitHub Pages |
| P2 | Android mobile application | Shares the same backend as the web app |
| P3 | Supabase as the database | Also use Supabase Auth, Storage, and Row Level Security |
| P4 | **Minimum 35 to 40 interfaces** (screens/pages) per platform | Includes landing page and login page |
| P5 | **Minimum 5 API keys** | **Ambiguous.** See Section 2.2 |

### 1.2 Testing requirements

| # | Requirement | Detail |
|---|---|---|
| T1 | Selenium E2E (web) | Runs against the **live GitHub Pages URL**, never localhost, in headless Chrome |
| T2 | Appium E2E (Android) | Runs on an Android emulator in CI, against the built APK |
| T3 | **100+ unique test cases** | Each test case has a unique ID. No duplicates or trivial copies |
| T4 | Test categories | UI/UX, functional, unit, validation, deployable-status |
| T5 | Load / baseline testing | 100 virtual users, 1 minute continuous, report RPS and min/avg/max response time |
| T6 | Security review | SAST, DAST (non-destructive), dependency scan, secrets scan |
| T7 | Reports | Excel (`.xlsx`) analysis and HTML report for every run |
| T8 | Folder separation | Web, mobile, load, and security tests live in **separate folders** |
| T9 | Node.js | Test frameworks are written in Node.js |
| T10 | Test cases run in GitHub Actions | Every push triggers the pipeline |

### 1.3 Automation requirements

| # | Requirement |
|---|---|
| A1 | Build and deploy the web app to GitHub Pages on every push |
| A2 | Wait for the deployment, verify HTTP 200, then run Selenium against the live URL |
| A3 | Build the APK, boot an emulator, install it, start Appium, run E2E |
| A4 | Run load tests and security scans |
| A5 | Generate Excel, HTML, Markdown summary, screenshots, and logs |
| A6 | Upload artifacts **even when tests fail** |
| A7 | Publish HTML reports to GitHub Pages (`latest/` and `history/`) |
| A8 | Publish a GitHub Actions Job Summary |
| A9 | Compute and display a **deployable status** (release readiness) |

---

## 2. Open Questions (Resolve Before or During Phase 2)

### 2.1 App idea
Not yet provided. Everything in Phase 2 onward depends on it. Until it arrives, build only the idea-independent scaffolding.

### 2.2 "Minimum 5 API keys" has three possible meanings

| Interpretation | What it means | Work involved |
|---|---|---|
| **A. API endpoints** | App exposes at least 5 API endpoints/resources | Supabase tables + views + RPC functions + Edge Functions |
| **B. Third-party integrations** | App uses at least 5 external services needing keys (maps, payments, email/SMS, push, AI, storage, analytics) | Integration code, key management, mocks for tests |
| **C. Keys issued to customers** | The system generates and manages API keys for its own users | Key generation, hashing, rotation, scopes, rate limiting |

**Default if the human does not answer:** treat it as **B (at least 5 third-party integrations)**, because it is the most work-intensive reading and also covers A. Document this in `docs/ASSUMPTIONS.md` and flag it clearly in your first status report.

### 2.3 Other items to confirm
- Android stack: React Native, Flutter, or native Kotlin? (**Default: React Native** so logic and design can be shared with a React web app.)
- Do the web and Android apps need feature parity? (**Default: yes**, with the same 35 to 40 screens.)
- Are 35 to 40 screens required per platform or combined? (**Default: per platform.**)
- Languages / localization needed? (**Default: English only.**)

---

## 3. Architecture

```
┌──────────────────┐      ┌──────────────────┐
│  Web (React+Vite) │      │ Android (RN APK) │
│  GitHub Pages      │      │ Built in CI      │
└────────┬─────────┘      └────────┬─────────┘
         │                         │
         └───────────┬─────────────┘
                     ▼
        ┌──────────────────────────┐
        │ Supabase                  │
        │ Auth · Postgres · RLS     │
        │ Storage · Edge Functions  │
        └──────────────────────────┘
                     │
        ┌────────────┴────────────┐
        ▼                         ▼
 Third-party APIs          Test Supabase project
 (≥5, if interpretation B) (separate from production)
```

### 3.1 Recommended stack

| Layer | Choice | Reason |
|---|---|---|
| Web | React + Vite + TypeScript | Static build, Pages-friendly |
| Android | React Native (Expo or bare) | Shares logic with web |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions) | Required by customer |
| Unit tests | Vitest (web), Jest (mobile) | Fast, standard |
| Web E2E | selenium-webdriver + Mocha or Jest | Required: Selenium |
| Mobile E2E | WebdriverIO + Appium 2 (UiAutomator2) | Required: Appium |
| Load | k6 (preferred) or Artillery | Native RPS and latency stats |
| Security | Semgrep, Trivy, Gitleaks, npm audit, OWASP ZAP baseline | Matches the security prompt |
| Reports | ExcelJS + custom HTML generator | Node.js, no extra runtime |

---

## 4. Repository Structure

Keep test suites **strictly separated**.

```
/
├── CLAUDE_AGENT_PROJECT_BRIEF.md
├── README.md
├── docs/
│   ├── ASSUMPTIONS.md
│   ├── SETUP.md
│   ├── SCREEN_INVENTORY.md
│   ├── API_INVENTORY.md
│   └── TEST_CASE_CATALOG.md
├── web-app/                      # React + Vite static frontend
├── mobile-app/                   # Android application
├── supabase/
│   ├── migrations/               # SQL schema + RLS policies
│   ├── functions/                # Edge Functions
│   └── seed/                     # Test-only seed data
├── tests/
│   ├── unit/
│   │   ├── web/
│   │   └── mobile/
│   ├── web-selenium/             # Selenium E2E (Node.js)
│   │   ├── pages/                # Page Object Model
│   │   ├── specs/
│   │   ├── utils/
│   │   └── config/
│   ├── mobile-appium/            # Appium E2E (Node.js, separate folder)
│   │   ├── screens/              # Screen Object Model
│   │   ├── specs/
│   │   ├── utils/
│   │   └── config/
│   ├── load/                     # k6 / Artillery
│   │   ├── scripts/
│   │   └── thresholds.json
│   └── security/
│       ├── semgrep/
│       ├── zap/
│       └── scripts/
├── reporting/                    # Shared report generators
│   ├── excel-report.js
│   ├── html-report.js
│   ├── summary-md.js
│   ├── deployable-status.js
│   └── merge-results.js
├── Test Results/                 # Generated, git-ignored
│   ├── Excel/Automation_Test_Report.xlsx
│   ├── HTML/execution-report.html
│   ├── Screenshots/
│   ├── Logs/
│   └── Summary/summary.md
├── Vulnerability Test Results/   # Generated, git-ignored
│   ├── security-review.md
│   ├── executive-summary.md
│   ├── dependency-report.md
│   ├── endpoint-inventory.xlsx
│   └── findings.xlsx
└── .github/workflows/
    ├── ci-build-test.yml
    ├── deploy-web-and-e2e.yml
    ├── android-e2e.yml
    ├── load-test.yml
    ├── security-review.yml
    └── publish-reports.yml
```

---

## 5. Phased Execution Plan

### Phase 0: Project scaffolding (idea-independent)
- Initialize monorepo, linting, formatting, `.gitignore`, `.env.example`.
- Create the folder structure in Section 4.
- Create `docs/ASSUMPTIONS.md` and log every assumption.
- **DoD:** repo installs cleanly with one command; folders exist; no secrets in Git.

### Phase 1: Supabase foundation
- Create migrations, RLS policies, seed data (test-only).
- Configure Auth (email/password at minimum).
- **Two Supabase projects:** `production` and `test`. All automated tests target `test` only.
- **DoD:** schema applied from migrations alone; RLS enabled on **every** table; anon key cannot read other users' rows.

### Phase 2: Screen inventory and design (needs the app idea)
- Produce `docs/SCREEN_INVENTORY.md` with **35 to 40 screens**, each with: ID, name, route, auth required, role, key components, and linked test case IDs.
- Mandatory screens: Landing, Login, Signup, Forgot/Reset Password, Dashboard, Profile, Settings, 404/Error, Notifications.
- Produce `docs/API_INVENTORY.md` (endpoints and the "5 API keys" per the resolved interpretation).
- **DoD:** every screen has at least 3 mapped test cases.

### Phase 3: Build web and Android apps
- Implement screens, navigation, and Supabase integration.
- Add stable test hooks: `data-testid` on web, `accessibilityLabel` / `testID` on mobile.
- **DoD:** all screens reachable; both apps build; no hardcoded secrets.

### Phase 4: Unit and validation tests
- Vitest/Jest tests for utilities, validators, hooks, state, and API wrappers.
- **DoD:** coverage report generated; threshold set in config (suggested: 70% lines).

### Phase 5: Selenium web E2E
- Page Object Model, one page object per screen.
- `BASE_URL` from environment variable only. **No `localhost` anywhere.**
- Headless Chrome, screenshot on failure, browser console log capture.
- **DoD:** all web specs pass against the deployed Pages URL.

### Phase 6: Appium Android E2E
- Screen Object Model, UiAutomator2 driver.
- APK path from environment variable.
- Screenshot on failure, `adb logcat` capture.
- **DoD:** suite passes on an emulator both locally and in CI.

### Phase 7: Load / baseline testing
See Section 8.

### Phase 8: Security review
See Section 9.

### Phase 9: Reporting
See Section 10.

### Phase 10: CI/CD and Pages publishing
See Sections 11 and 12.

### Phase 11: Documentation and handoff
- `README.md`, `docs/SETUP.md` (local and CI), troubleshooting section.
- **DoD:** a new developer can run everything by following `SETUP.md` alone.

---

## 6. Test Case Strategy (100+ Unique Cases)

### 6.1 Rules
- Every test case has a **unique ID**: `<PLATFORM>-<CATEGORY>-<NNN>` (e.g., `WEB-FUNC-014`, `AND-UIUX-007`).
- No two cases may assert the same behavior on the same screen.
- Every case is listed in `docs/TEST_CASE_CATALOG.md` with: ID, title, category, screen, preconditions, steps, expected result, priority.
- **Target counts (minimums):**

| Category | Web | Android | Total |
|---|---|---|---|
| Functional E2E | 30 | 25 | 55 |
| UI/UX | 15 | 15 | 30 |
| Validation | 15 | 10 | 25 |
| Unit | 25 | 15 | 40 |
| Navigation / smoke | 8 | 8 | 16 |
| **Subtotal (non-load, non-security)** | **93** | **73** | **166** |

This comfortably exceeds the 100 unique case requirement. Load and security checks are additional.

### 6.2 Category definitions and example cases

**Functional**
- Signup creates account and lands on dashboard.
- Login with valid credentials succeeds; logout clears the session.
- CRUD on each main entity (create, read, update, delete).
- Search, filter, sort, pagination.
- Role-based access (user vs admin screens).
- File upload and download.

**UI/UX**
- Layout renders at mobile, tablet, and desktop widths (web).
- Orientation change and different screen sizes (Android).
- Loading, empty, and error states are shown.
- Buttons have visible focus/pressed states; touch targets at least 44px (web) / 48dp (Android).
- Color contrast and basic accessibility labels.
- Navigation consistency: back button, breadcrumbs, menu.

**Validation**
- Empty required fields blocked.
- Email format, password strength, max length, special characters.
- Duplicate email on signup rejected.
- Numeric and date ranges enforced.
- Server-side validation errors displayed correctly.
- XSS-looking input is safely rendered, not executed.

**Unit**
- Validators, formatters, date utilities.
- API client wrappers (with Supabase mocked).
- State reducers/stores, custom hooks.
- Permission helper functions.

**Smoke / Navigation**
- Every route returns a rendered page (web) and every screen opens (Android).
- No console errors on first load.

### 6.3 Test data rules
- Use dedicated test accounts created by seed scripts. Never real user data.
- Each test creates its own data where possible and cleans it up (test project only).
- Tests must be independent. No test may depend on another test's side effects.

---

## 7. Test Framework Requirements

### 7.1 Selenium (web) in `tests/web-selenium/`
- `selenium-webdriver` with ChromeDriver, headless in CI.
- `config/env.js` reads `BASE_URL`, `TEST_USER_EMAIL`, `TEST_USER_PASSWORD`, `HEADLESS`.
- Explicit waits only. No fixed `sleep` calls.
- Retry flaky tests at most once and report retried tests separately.
- On failure: save screenshot to `Test Results/Screenshots/`, browser logs to `Test Results/Logs/`.
- Emit machine-readable results (JSON) for the reporter.

### 7.2 Appium (Android) in `tests/mobile-appium/`
- WebdriverIO + Appium 2 + UiAutomator2.
- Capabilities from env: `APK_PATH`, `ANDROID_DEVICE_NAME`, `ANDROID_PLATFORM_VERSION`.
- Reset app state between tests (`noReset: false` or explicit clear).
- On failure: screenshot, `adb logcat` dump, optional screen recording.
- Emit JSON results in the same schema as Selenium so one reporter handles both.

### 7.3 Shared result schema (JSON)

```json
{
  "id": "WEB-FUNC-014",
  "title": "User can update profile name",
  "platform": "web",
  "category": "functional",
  "screen": "Profile",
  "status": "passed | failed | skipped",
  "durationMs": 1832,
  "error": null,
  "screenshot": "Screenshots/WEB-FUNC-014.png",
  "timestamp": "2026-01-01T10:00:00Z"
}
```

---

## 8. Load / Baseline Testing

### 8.1 Scenario
- **100 virtual users**, constant, for **1 minute**.
- Target: the Supabase REST endpoints and Edge Functions that the apps actually use (login, list, read, create).
- Run against the **test** Supabase project only. Never production.

### 8.2 k6 outline

```js
export const options = {
  scenarios: {
    baseline: {
      executor: 'constant-vus',
      vus: 100,
      duration: '1m',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],      // under 1% errors
    http_req_duration: ['p(95)<800'],    // 95% under 800 ms (tune per customer)
  },
};
```

### 8.3 Metrics to capture and report

| Metric | Meaning |
|---|---|
| Total requests | Count sent in the 1-minute window (often thousands) |
| **Requests per second (RPS)** | e.g., 120 req/s means the API handles about 120 requests every second |
| **Response time: min / avg / max** | e.g., 50 ms / 250 ms / 1500 ms |
| p90 / p95 / p99 | Tail latency |
| Error rate | Failed requests / total |
| Data transferred | In/out |

### 8.4 Cautions
- Supabase free tier has rate limits. If you see 429 responses, **report them as a finding**, do not hide them.
- Use a ramp-up of about 10 seconds if the plan limits connections. State this in the report.
- Output JSON summary → feeds the Excel "Load Test" sheet and the deployable-status gate.

---

## 9. Security Review

Follow the security assessment prompt supplied by the customer. Summary of required behavior:

### 9.1 Role and approach
Act as a senior application security engineer and penetration tester. **Detection only. Non-destructive. No data modification.**

### 9.2 Phases
1. **Backend discovery:** framework, language, auth mechanism, authorization model, DB/ORM, middleware, uploads, sessions, third-party integrations → inventory report.
2. **API discovery:** all endpoints from routes, controllers, OpenAPI, GraphQL, Supabase tables/RPC/Edge Functions → API inventory (endpoint, method, auth required, expected roles, file path).
3. **SAST:** authentication, authorization (IDOR, RBAC, privilege escalation, multi-tenant), input validation, injection (SQL, NoSQL, command, template, path traversal, SSRF, XXE), cryptography, sensitive data, business logic, configuration (debug mode, headers, CORS, CSP).
4. **DAST** (only if a live URL exists): missing/invalid/expired token, horizontal and vertical access, IDOR, JWT tampering, injection detection, rate limiting, file upload checks, excessive data exposure, error leakage.
5. **Dependency scanning:** Semgrep, Trivy, Gitleaks, dependency review, OWASP Dependency-Check where applicable.
6. **Report:** every finding has severity (Critical/High/Medium/Low), type, file path, endpoint, description, exploitation scenario, impact, recommended fix.
7. **Executive summary:** counts per severity, top 3 risks, security score out of 100.

### 9.3 Supabase-specific checks (mandatory)
- RLS enabled on **every** table in `public`; no policy of `using (true)` on sensitive data.
- `service_role` key **absent** from web bundle, mobile bundle, and Git history.
- Storage buckets: public vs private reviewed; policies tested.
- Edge Functions validate the JWT and input.
- Auth settings: email confirmation, password policy, redirect URL allow-list.
- RPC functions use `security invoker` unless there is a documented reason.

### 9.4 Output files
```
Vulnerability Test Results/
├── security-review.md
├── executive-summary.md
├── dependency-report.md
├── endpoint-inventory.xlsx
└── findings.xlsx
```

Excel sheets: **Security Findings**, **Endpoint Inventory**, **Dependency Vulnerabilities**, **Risk Summary**.

### 9.5 CI behavior
Security workflow fails the build **only on Critical** findings. High/Medium/Low are reported but do not fail.

---

## 10. Reporting

### 10.1 Output layout

```
Test Results/
├── Excel/Automation_Test_Report.xlsx
├── HTML/execution-report.html
├── Screenshots/
├── Logs/
└── Summary/summary.md
```

### 10.2 Excel workbook: `Automation_Test_Report.xlsx`

| Sheet | Contents |
|---|---|
| Summary | Build number, date, commit SHA, totals, pass rate, deployable status |
| Web Selenium | One row per test: ID, title, category, screen, status, duration, error |
| Android Appium | Same columns |
| Unit Tests | Same columns plus coverage |
| Validation & UI/UX | Filtered view by category |
| Load Test | VUs, duration, total requests, RPS, min/avg/max/p95/p99, error rate |
| Security Summary | Counts by severity, security score |
| Failures | Failed tests with reason and screenshot path |
| Screen Coverage | Each of the 35 to 40 screens with number of tests and pass rate |
| Charts | Pass/fail pie, category bar, load latency |

Use conditional formatting: green for passed, red for failed, amber for skipped.

### 10.3 HTML report: `execution-report.html`
- Self-contained single page (inline CSS and JS, embedded screenshots as relative links).
- Header with build, date, commit, deployable status badge.
- Tabs: Overview, Web, Android, Unit, Load, Security, Failures.
- Filter by status/category, search by test ID.
- Light and dark mode.

### 10.4 Markdown summary: `summary.md`
Also written to `$GITHUB_STEP_SUMMARY`.

```markdown
# Live E2E Test Summary
Deployment URL: <url>
Build Number: <n>   Execution Date: <date>

| Total | Passed | Failed | Skipped | Pass Rate |
|---|---|---|---|---|

## Failed Tests
- <Test ID> <Name>: <Failure reason>

## Load Test
RPS: <n> | Avg: <ms> | Min: <ms> | Max: <ms> | p95: <ms> | Errors: <%>

## Security
Critical: <n> High: <n> Medium: <n> Low: <n> Score: <n>/100

## Deployable Status: ✅ READY / ⚠️ READY WITH WARNINGS / ❌ NOT READY
Report: <Pages URL>
```

### 10.5 Deployable status logic (`reporting/deployable-status.js`)

| Condition | Result |
|---|---|
| Deployment HTTP check fails | ❌ NOT READY |
| Any Critical security finding | ❌ NOT READY |
| Web or Android pass rate under 90% | ❌ NOT READY |
| Load error rate over 1% or p95 over threshold | ❌ NOT READY |
| Pass rate 90 to 98%, or High findings present | ⚠️ READY WITH WARNINGS |
| Pass rate over 98%, no Critical/High, load within thresholds | ✅ READY |

Thresholds live in one config file so the customer can adjust them.

---

## 11. GitHub Pages Layout (App and Reports Share One Site)

GitHub Pages serves **one** site per repository. The app and the reports must be combined into a single deployed artifact, or the second deploy will overwrite the first.

```
https://<username>.github.io/<repo>/
├── index.html, assets/ ...           ← the web app
└── reports/
    ├── latest/
    │   ├── execution-report.html
    │   ├── summary.md
    │   ├── screenshots/
    │   └── logs/
    └── history/
        ├── build-001/
        ├── build-002/
        └── build-003/
```

**Report URL:** `https://<username>.github.io/<repo>/reports/latest/execution-report.html`

### 11.1 Strategy (pick the simplest that works)
**Option 1 (recommended): `gh-pages` branch for reports.**
- App deploys via `actions/deploy-pages` or writes to the root of `gh-pages`.
- Reports job checks out `gh-pages`, copies `Test Results/HTML` to `reports/latest/` and `reports/history/build-<run_number>/`, and commits.
- Use `keep_files: true` (e.g., `peaceiris/actions-gh-pages`) so the app and old reports are not wiped.

**Option 2: single combined artifact.**
- Final job downloads the app build and previous history, assembles the folder tree above, and deploys once with `actions/deploy-pages`.

Whichever you choose, document it in `docs/SETUP.md` and make sure a report publish never deletes the app, and an app deploy never deletes reports.

### 11.2 Vite base path
Set `base: '/<repo>/'` in `vite.config` and use hash or base-aware routing so deep links work on Pages (add a `404.html` SPA fallback if using browser history routing).

---

## 12. GitHub Actions Workflows

### 12.1 Required behavior

| Workflow | Trigger | Responsibility |
|---|---|---|
| `ci-build-test.yml` | push, pull_request | Install, lint, build, **unit tests**, coverage |
| `deploy-web-and-e2e.yml` | push, workflow_dispatch (PRs only if a preview environment exists) | Build web → deploy to Pages → wait until live → verify HTTP 200 → run Selenium on `BASE_URL` → reports |
| `android-e2e.yml` | push, pull_request, workflow_dispatch | Setup JDK and Android SDK → build APK → boot emulator → install APK → start Appium → run Appium tests → reports |
| `load-test.yml` | push to main, workflow_dispatch, schedule (optional) | Run k6 with 100 VUs for 1 minute against the **test** project |
| `security-review.yml` | push, pull_request, workflow_dispatch | Auto-detect stack, Semgrep, Trivy, Gitleaks, dependency scan, optional DAST; **fail only on Critical** |
| `publish-reports.yml` | `workflow_run` after the above, or called as a reusable workflow | Merge results → Excel/HTML/Summary → deployable status → publish to Pages |

A single consolidated workflow with multiple jobs is also acceptable, provided the stages and artifacts below are preserved.

### 12.2 Non-negotiable pipeline rules
1. **Deploy → Verify → Test.** Selenium never starts before the URL returns HTTP 200 (poll with timeout and backoff, e.g., up to 5 minutes).
2. **Never test localhost.** `BASE_URL` is the Pages URL.
3. **Upload artifacts with `if: always()`** so reports exist even when tests fail.
4. **Concurrency control:** use `concurrency` groups so overlapping pushes do not collide on Pages.
5. **Pin action versions** and set minimal `permissions:` (`contents`, `pages: write`, `id-token: write` only where needed).
6. **Emulator caching:** cache AVD and Gradle to reduce the 15 to 30 minute runtime. Use `reactivecircus/android-emulator-runner` with hardware acceleration (KVM) on `ubuntu-latest`.
7. **Job Summary:** write to `$GITHUB_STEP_SUMMARY` on every run.
8. **Build number:** use `${{ github.run_number }}` for `history/build-NNN`.
9. **Fork PRs:** secrets are unavailable. Skip secret-dependent jobs gracefully with a clear message.

### 12.3 Android pipeline order (as required)
1. Checkout
2. Setup JDK, Node, Android SDK
3. Build APK
4. Start Android emulator
5. Install APK
6. Start Appium server
7. Execute Appium E2E tests
8. Generate JSON, then Excel, HTML, and Markdown reports
9. Upload artifacts (always)
10. Publish HTML to GitHub Pages
11. Write the Job Summary:

```
# Android Appium Test Summary
Build Number: ...   Execution Date: ...
Total / Passed / Failed / Pass Rate
Report URL: https://<username>.github.io/<repo>/reports/latest/execution-report.html
```

### 12.4 Artifacts to upload
- `Automation_Test_Report.xlsx`
- HTML report
- Screenshots
- Logs
- `summary.md`
- Load test JSON
- Security reports

### 12.5 Repository settings and secrets

**Settings → Pages:** Source = **GitHub Actions** (or `gh-pages` branch, depending on the strategy in 11.1).

**Secrets (Settings → Secrets and variables → Actions):**

| Name | Purpose | Notes |
|---|---|---|
| `SUPABASE_TEST_URL` | Test project URL | Test project only |
| `SUPABASE_TEST_ANON_KEY` | Test project anon key | Safe for client with RLS |
| `SUPABASE_TEST_SERVICE_ROLE_KEY` | Seeding and cleanup in CI only | **Never in app bundles** |
| `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` | E2E login | Dedicated test account |
| Third-party keys | One per integration | Use sandbox/test keys |
| `ANDROID_KEYSTORE_*` | Only if building signed release APK | Optional |

**Variables:** `BASE_URL`, `LOAD_VUS=100`, `LOAD_DURATION=1m`.

---

## 13. Security and Safety Rules for the Agent

- **Never** place `service_role` or any private key in `web-app/`, `mobile-app/`, or workflow logs.
- **Never** run load tests, DAST, or destructive tests against production.
- Mask secrets in logs (`::add-mask::`).
- Keep `.env` out of Git; maintain `.env.example` with placeholders only.
- Run Gitleaks before the first commit and in CI.
- If you find an exposed secret, stop, report it, and recommend rotation.
- Do not claim a test passed without running it. If something cannot run in your environment (e.g., no emulator), say so clearly and provide the exact command for the human to run.

---

## 14. Definition of Done (Whole Project)

- [ ] 35 to 40 screens implemented on both web and Android, including landing and login
- [ ] "5 API keys" requirement resolved with the customer and implemented
- [ ] Supabase schema, RLS, and seed data versioned in Git
- [ ] 100+ unique test cases cataloged with unique IDs (target 160+)
- [ ] Unit, validation, UI/UX, functional, and navigation tests all present
- [ ] Selenium suite runs against the live Pages URL
- [ ] Appium suite runs on an Android emulator in CI
- [ ] Load test: 100 VUs for 1 minute with RPS, min/avg/max, p95, error rate reported
- [ ] Security review complete with all five output files
- [ ] Excel report with all required sheets, plus HTML and Markdown summaries
- [ ] Reports published at `/reports/latest/` and `/reports/history/build-NNN/`
- [ ] Deployable-status gate implemented and shown in Job Summary
- [ ] Artifacts upload even on failure
- [ ] Workflows fail only where specified (security: Critical only)
- [ ] `docs/SETUP.md` covers local and CI execution
- [ ] No secrets in repository or logs

---

## 15. First Actions for the Agent

1. Read this brief fully.
2. Create `docs/ASSUMPTIONS.md` and record: "5 API keys" interpretation (default B), Android stack (default React Native), screens per platform (default 35 to 40 each).
3. Ask the human for: the **app idea** and confirmation of the **"5 API keys" meaning**.
4. While waiting, complete **Phase 0** and the idea-independent parts of **Phases 5, 6, 7, 9, and 10** (framework skeletons, report generators, workflow files, Pages publishing).
5. Report status after each phase with: what was built, what was verified (and how), what is blocked, and what you need from the human.
