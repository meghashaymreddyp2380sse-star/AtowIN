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
- App and reports currently do not share a combined Pages deployment artifact. A report publisher/history retention job must be added before report publishing is enabled, to avoid one deployment overwriting the other.

## Feature flags and integrations

- Web: `VITE_ENABLE_FUEL_DELIVERY` (defaults on) and `VITE_ENABLE_SWIGGY` (defaults off).
- Android build: `ENABLE_FUEL_DELIVERY` (defaults on) and `ENABLE_SWIGGY` (defaults off).
- Swiggy remains mock/planned only pending approval, official API docs, credentials and static-IP gateway decision.
- Maps, Razorpay, FCM, MSG91, Resend and Google Identity integrations need their provider configuration and secrets. Server secrets belong only in Supabase Edge Function settings or protected CI secrets.

## CI secrets/variables

Use repository Actions secrets for `SUPABASE_TEST_URL`, `SUPABASE_TEST_ANON_KEY`, and (only for server-side seed/cleanup) `SUPABASE_TEST_SERVICE_ROLE_KEY`. Set `BASE_URL` to the deployed HTTPS Pages URL for Selenium. Add provider sandbox secrets only when their adapters are implemented. Skip secret-dependent jobs on forks.

## Troubleshooting

- If pnpm reports ignored install scripts, review `allowBuilds` in `pnpm-workspace.yaml`; only explicitly required scripts are approved.
- If a Pages deep link fails, verify `VITE_BASE` matches `/<repository>/` and the generated `404.html` is included in the deployed artifact.
- If migration application fails, check that Supabase PostGIS is available in the `extensions` schema and apply only to a disposable/test database while diagnosing.
- Build/test results and blockers are recorded in `docs/PROJECT_STATUS.md`.
