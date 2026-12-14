# Setup and handoff

## Requirements

- Node.js 22.13 or later and pnpm 11.25.0 (`corepack enable`, then `corepack prepare pnpm@11.25.0 --activate`).
- Supabase CLI and Docker for local database/migrations.
- Android Studio SDK/JDK 17 and an emulator for Android builds.

## Install and run

```sh
pnpm install --frozen-lockfile
pnpm --filter @atowin/web-app dev
pnpm --filter @atowin/web-app build
pnpm --filter @atowin/shared test
```

Create a local `.env` from `.env.example` for client-safe test configuration. Never put a service role key in a `VITE_*` variable. The current landing page can render without Supabase credentials; Google sign-in stays unavailable until the provider is configured.

## Supabase schema

The migration set is under `supabase/migrations/`. For a local disposable database:

```sh
supabase start
supabase db reset
```

For hosted test and production, create separate Supabase projects in Mumbai, set the CLI project link for each deliberately, and apply migrations. Never run seeds, load tests, or DAST on production. `estimate_service_price` is service-role-only and is called by the JWT-validating `estimate-price` Edge Function. Database application and RLS tests still need to be run before deployment.

Create private `kyc-documents` and `job-proofs` buckets through the migration. Review the storage policies after applying them. Deterministic Auth users and seed records have not yet been added.

## Google OAuth

1. In Google Cloud Console, create a project and configure an OAuth consent screen for the app. Use external audience in **Testing** for development and add only intended test accounts. Request only `openid`, `email`, and `profile`.
2. Create a **Web application** OAuth client. Set authorized JavaScript origins to the active Vercel deployment origin and the eventual production origin. Add Supabase Auth's provider callback URL (`https://<supabase-project-ref>.supabase.co/auth/v1/callback`) as the authorized redirect URI.
3. In Supabase Dashboard → Authentication → Providers → Google, enable Google and enter the Web client ID and client secret. In Authentication → URL Configuration, set the Site URL and allow-list the exact web callback URLs (`/auth/callback`) for the active staging and production origins. Add the GitHub Pages origin only after that deployment exists.
4. The web client uses PKCE. Configure `VITE_SUPABASE_URL` and the public anon/publishable key in Vercel; do not use the service-role key in a `VITE_*` variable. `web-app/src/App.tsx` exchanges the authorization code at `/auth/callback`.
5. For Android, register package `in.atowin.app`. Obtain the signing SHA-1 from the Android debug/release signing configuration (`./gradlew signingReport` after native prebuild), then create an Android OAuth client with that package and SHA-1. Configure the native Google Sign-In plugin with the Web client ID; the app passes the ID token to Supabase Auth.
6. Keep the OAuth client secret only in Supabase Auth provider settings. Client IDs are identifiers, not secrets, but should still be supplied through app configuration. Never add client secrets to source, app bundles or CI logs.

Web OAuth/PKCE and native Google ID-token sign-in code are implemented. A dedicated Google Cloud project (`AtowIN OAuth`, project ID `speedy-cargo-517612-p8`) and Web client are configured; the consent screen is in Testing mode with the approved account as a test user. Supabase Google provider is enabled and web Google sign-in was verified on staging through the `/auth/callback` route to `/onboarding`. Create an Android OAuth client only after obtaining the package signing SHA-1. Public Google verification/publishing remains outstanding. A test-only authentication path is not implemented; never enable one in production.

## Hosting

- **GitHub Pages:** web workflow builds with `VITE_BASE=/<repo>/` and deploys the static bundle. Browser history deep links use a 404 fallback. Selenium must run after the deployed URL returns HTTP 200.
- **Vercel:** the `atowin` project and READY stable staging alias exist at `https://atowin-resolve18.vercel.app`. The project is not connected to the private GitHub repo yet. Its Vite output directory is `web-app/dist`; use the root `vercel.json` SPA rewrite/security headers and `VITE_BASE=/`. Client-safe Supabase values are configured for Preview.
- The app and Android reports share a single Pages site. See [Phase 7](#phase-7) for deployment, verification and retention.

## Feature flags and integrations

- Web: `VITE_ENABLE_FUEL_DELIVERY` (defaults on) and `VITE_ENABLE_SWIGGY` (defaults off).
- Android build: `ENABLE_FUEL_DELIVERY` (defaults on) and `ENABLE_SWIGGY` (defaults off).
- Swiggy remains mock/planned only pending approval, official API docs, credentials and static-IP gateway decision.
- Maps, Razorpay, FCM, MSG91, Resend and Google Identity integrations need their provider configuration and secrets. Server secrets belong only in Supabase Edge Function settings or protected CI secrets.

## CI secrets/variables

Configure repository Actions variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the public client settings. These are bundled into the app. No additional repository secrets are required for the signed-out tests. GitHub supplies the workflow token and Pages OIDC identity. Never supply a server key to these jobs.

## Troubleshooting

- If pnpm reports ignored install scripts, review `allowBuilds` in `pnpm-workspace.yaml`; only explicitly required scripts are approved.
- If a Pages deep link fails, verify `VITE_BASE` matches `/<repository>/` and the generated `404.html` is included in the deployed artifact.
- If migration application fails, check that Supabase PostGIS is available in the `extensions` schema and apply only to a disposable/test database while diagnosing.
- Build/test results and blockers are recorded in `docs/PROJECT_STATUS.md`.

## Phase 7

The [public app](https://meghashaymreddyp2380sse-star.github.io/AtowIN/) and [latest Android report](https://meghashaymreddyp2380sse-star.github.io/AtowIN/reports/latest/execution-report.html) use the same Pages deployment.

### GitHub Actions

1. In Settings → Pages, choose GitHub Actions. Allow the github-pages environment to deploy from main. Enable Actions, including the browser and Android emulator actions. Add the two public variables above. For Google sign-in, allow the exact callback `https://meghashaymreddyp2380sse-star.github.io/AtowIN/auth/callback` in the Supabase redirect list.
2. Push to main or choose **Actions → Automated Testing & Report Pipeline → Run workflow → main**. The workflow builds Vite, restores Android history, deploys Pages, checks for HTTP 200 and the expected Git SHA, and runs Chrome. Pull requests build and check the existing live site only when available. Non-main pushes exercise the published site without replacing it.
3. For an optional mobile run, select **Include Android APK build and Appium tests** on manual dispatch. In parallel, `.github/workflows/android-e2e.yml` builds an x86_64 APK with the JS bundle embedded. It starts an Android 14 emulator, installs the APK and runs Appium with UiAutomator2. The test APK is for emulator use only. Android tests cover startup and the service chooser. They do not complete a booking.
4. Open the run summary and download **AtowIN-All-Reports**. Extract the ZIP and start with `README.md`. It collects unit results, Selenium evidence, load metrics, security output and any Android evidence even when tests fail. The optional Android publishing job rebuilds the combined Pages artifact from the identical web build and Android evidence. The public site includes signed-out Android screenshots and the structured test log. Full runner logs and workbooks remain in Actions. Do not publish authenticated screenshots or device logs containing personal data.
5. Previous builds appear at `reports/history/build-001/execution-report.html` and subsequent build numbers. The next deployment restores the latest unexpired `pages-history` artifact. Archive it before its retention period expires if the repo will be idle. Re-running the same build replaces that build's report.

### Local web execution

Use Node 24, pnpm 11.25.0 and Chrome. Run from the workspace root in PowerShell. Use only the deployed Pages project. The initialization step resets prior local test screenshots and the structured log, so archive earlier evidence first.

```powershell
pnpm install --frozen-lockfile
$env:BASE_URL = 'https://meghashaymreddyp2380sse-star.github.io/AtowIN/'
$env:HEADLESS = 'true'
node reporting/run.js web init
pnpm --filter @atowin/web-e2e test 2>&1 | Tee-Object 'Test Results/Logs/selenium.log'
if ($LASTEXITCODE) { node reporting/run.js web failure } else { node reporting/run.js web success }
```

Set `CHROME_BINARY` and `CHROMEDRIVER` to matching executables if automatic discovery selects different versions. The page object is in `tests/web-selenium/pages`, configuration in `config` and cases in `specs`. The 104 cases cover 48 routes and four interactions each at 1440 × 950 and 390 × 844. Restricted screens are checked in signed-out state.

### Local Android execution

Use JDK 17, Android SDK, adb and a running Android 14 x86_64 emulator. After installing dependencies, run in Bash from the repository root. Supply the public client variables if needed.

```bash
export GITHUB_WORKSPACE="$PWD"
export BASE_URL=https://meghashaymreddyp2380sse-star.github.io/AtowIN/
export APK_PATH="$PWD/mobile-app/android/app/build/outputs/apk/release/app-release.apk"
(cd mobile-app && pnpm exec expo prebuild --platform android --non-interactive --no-install && cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=x86_64)
node reporting/run.js android init
if bash scripts/appium-ci.sh; then node reporting/run.js android success; else node reporting/run.js android failure; fi
```

Web and Android run in separate CI workspaces. Both use `reporting/evidence.js` and `reporting/run.js` to produce the following files.

```text
Test Results/
  Excel/Automation_Test_Report.xlsx
  HTML/execution-report.html
  Screenshots/
  Logs/tests.jsonl
  Summary/summary.md
```

### Isolated load test

The **API Load Testing** job in the same pipeline runs on push or manual dispatch. For local execution use Bash, Linux Docker and `GITHUB_RUN_ID=$(date +%s) bash tests/load/run.sh`. No production URL or token is accepted. The internal Docker network hosts PostgreSQL/PostGIS with migrations 001 and 009, fixture platform objects, and PostgREST running requests as the authenticated database role. The network exposes no host ports. This benchmark measures seeded pricing reads only. It excludes public network, OAuth, dispatch and wallet latency.

Each of 100 virtual users repeats the pricing read with a 200 ms pause for 60 seconds. Require HTTP 200, the seeded ₹20 rate, less than 1% HTTP errors and p95 under 800 ms. Download `load-results/metrics.json` for throughput, errors and latency statistics.
