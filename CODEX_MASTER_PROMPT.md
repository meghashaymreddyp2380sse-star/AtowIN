# MASTER PROMPT: Roadside Towing + Fuel Delivery App (India)

> Paste this whole file into Codex as the first message. Attach `CLAUDE_AGENT_PROJECT_BRIEF.md` to the repo root as well.
> It is written to be tool-agnostic so it also works in Antigravity and OpenCode. Step 0 tells the agent to save the key rules into `AGENTS.md` so a tool switch loses nothing.

---

## 0. FIRST, DO THIS

1. Read this entire prompt and `CLAUDE_AGENT_PROJECT_BRIEF.md` (the client brief) before writing code.
2. **Source of truth:** the brief governs testing, CI/CD, reporting, security, load testing and repo structure. This prompt governs the app idea, auth, hosting and design. If they conflict, this prompt wins, and you log the conflict in `docs/ASSUMPTIONS.md`.
3. Create `AGENTS.md` at the repo root containing: project summary, tech stack, folder map, the hard rules in Section 12, and the current phase. Update it at the end of every phase. It must point to `docs/PROJECT_STATUS.md`. This is how work survives switching between Codex, Antigravity and OpenCode.
4. Create `docs/ASSUMPTIONS.md` and log every assumption you make.
5. Work phase by phase (Section 11). Finish each phase's Definition of Done before moving on. After each phase report: what was built, what was verified and how, what is blocked, what you need from me.
6. Never claim something passed without running it. If you cannot run it (no emulator, no keys), say so and give the exact command for me to run.
7. **Keep `docs/PROJECT_STATUS.md` current at all times (Section 13).** Another agent may take over at any moment, including mid-task when a usage limit hits. Update it after every task, not only every phase.

---

## 1. PRODUCT

**What:** A Rapido-style on-demand app for vehicle breakdowns in **India**.
**Two services we fulfil ourselves:**
- **Towing:** a tow crew picks up a broken-down vehicle and takes it to a garage or home.
- **Fuel delivery:** a delivery partner brings petrol/diesel to a stranded customer.

**Working name:** `[APP_NAME]` (placeholder; keep it in one config constant so it can be renamed in one place).

**Market:** India. Currency INR (₹). Phone numbers `+91`. Distances in km. Default launch city: Chennai (make city/zone configurable). English UI only for v1, but keep all strings in a translation file so Tamil/Hindi can be added later.

### 1.1 Roles
| Role | Does |
|---|---|
| Customer | Requests tow or fuel, tracks the helper, pays, rates |
| Provider (tow driver OR fuel runner) | Completes KYC, goes online, accepts jobs, navigates, completes with OTP/photo proof, earns |
| Admin | Approves providers, sets pricing and zones, watches live map, resolves disputes |

Tow driver and fuel runner are ONE `provider` role with a `service_type` field. One app, role-based screens.

### 1.2 Core flow (both services)
1. Customer opens app, picks **Tow** or **Fuel**, confirms location (map pin).
2. Fuel: pick fuel type + litres. Tow: pickup + drop-off.
3. Sees upfront price estimate, confirms.
4. System finds the nearest online provider (PostGIS). Provider has ~30 s to accept, else it cascades to the next one.
5. Customer sees live tracking, provider details, can call/chat.
6. On arrival customer shares a 4-digit OTP to start the job.
7. Job completes (photo proof), customer pays, both rate each other.

**Job state machine:** `requested -> searching -> accepted -> arriving -> in_progress -> completed`, plus `cancelled` and `no_provider_found`. Enforce transitions server-side (Edge Function or DB function), never only in the client.

### 1.3 Pricing
- Tow = base fee + per-km rate (+ optional night/surge multiplier), set per zone by admin.
- Fuel = fuel price per litre (admin-editable) x litres + delivery fee.
- Price is calculated **server-side** in an Edge Function. The client only displays it.

### 1.4 Fuel delivery legal flag
Carrying loose petrol is tightly regulated in India (Petroleum Act / PESO rules). Build fuel delivery behind a feature flag `ENABLE_FUEL_DELIVERY` (default on in test, configurable in prod). Add a short note in `docs/ASSUMPTIONS.md` that the client must confirm licensing before launch. Do not give legal advice in the UI.

---

### 1.5 Third service: food and groceries via Swiggy (partner integration)
The app also lets customers order **food (Swiggy Food)** and **groceries (Swiggy Instamart)** through **Swiggy Builders Club** APIs (see Section 5.1). Important differences from towing and fuel:
- **Swiggy fulfils these orders with its own delivery partners.** Our provider network is not involved. Our app is only the ordering surface.
- It is **optional and feature-flagged** (`ENABLE_SWIGGY`, default off until Swiggy approves access). The whole app must work perfectly with the flag off.
- Dineout (table booking) is **out of scope for v1** unless I say otherwise.

---

## 2. SCREENS: 46 PER PLATFORM (web and Android, full parity)

Every screen gets an ID, route, role, auth requirement, key components and at least 3 mapped test cases in `docs/SCREEN_INVENTORY.md`. Every interactive element gets `data-testid` (web) / `testID` + `accessibilityLabel` (mobile).

| Group | # | Screens |
|---|---|---|
| Auth | 8 | Landing, Login (Continue with Google), Signup/Role pick, Phone verify (OTP), Account recovery help, Session expired, Role onboarding, 404/Error |
| Customer | 13 | Home map, Choose service, Tow request, Fuel request, Price estimate, Finding provider, Live tracking, Provider details/chat/call, Payment, Trip complete + rating, Order history, Order detail/invoice, Saved places and vehicles |
| Provider | 9 | KYC upload, Verification status, Home (go online/offline), Incoming job, Active job navigation, Job completion (OTP + photo), Earnings, Payout/bank details, Job history |
| Admin | 6 | Dashboard, Provider approvals, Live map, Pricing and zones, User management, Orders and disputes |
| Common | 4 | Profile, Settings, Notifications, Help/Support |
| Food and Groceries (Swiggy, behind `ENABLE_SWIGGY`) | 6 | Food and Groceries hub, Restaurant search/list, Restaurant menu, Instamart browse/search, Cart and checkout, Swiggy order tracking |

Total = 46, which exceeds the brief's 35 to 40 minimum, so the minimum is safely met even if the Swiggy screens are hidden by the flag. (Password reset screens are intentionally absent because auth is Google-only.) Swiggy order history appears inside the existing Order history screen.

---

## 3. AUTH: GOOGLE OAUTH ONLY

- **Supabase Auth with the Google provider.** No email/password in production.
- **Web:** `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })`.
- **Android:** native Google Sign-In (`@react-native-google-signin/google-signin`) then `supabase.auth.signInWithIdToken({ provider: 'google', token })`.
- Two OAuth clients in Google Cloud Console: **Web** and **Android** (needs package name + SHA-1). Document the exact setup steps in `docs/SETUP.md`.
- **Redirect URL allow-list** in Supabase must include: the GitHub Pages URL, the Vercel production URL, and Vercel preview pattern. Never `localhost` in the test pipeline.
- A Google login does not prove identity. **Providers must also verify their phone via OTP (MSG91)** and complete KYC before they can go online.
- Roles live in a `profiles.role` column (or custom claim), assigned at onboarding. `admin` can only be set by the service role / SQL, never from the client.
- **E2E testing cannot automate real Google login.** Create a **test-only** sign-in path that exists only in the Supabase **test** project and test builds: seeded users with a signed session injected by the test harness (or email/password enabled on the test project only). It must be impossible to enable in production. Document this clearly and flag it in the security review.

---

## 4. TECH STACK

| Layer | Choice |
|---|---|
| Web | React + Vite + TypeScript, Tailwind, shadcn/ui components, Motion (motion.dev), react-router (hash or base-aware routing) |
| Android | React Native (Expo with dev builds), TypeScript, Reanimated, Skia for graphic effects |
| Backend | Supabase: Postgres + PostGIS, Auth (Google), Realtime (live location and job status), Storage (KYC and proof photos, private buckets), Edge Functions. Region: **Mumbai (ap-south-1)** |
| Shared | `packages/shared`: types, validators, API client, design tokens, i18n strings |
| Tests / CI / reports / load / security | Exactly as in the brief (Vitest, Jest, selenium-webdriver, WebdriverIO + Appium 2, k6, Semgrep, Trivy, Gitleaks, ZAP baseline, ExcelJS) |

Use a monorepo (pnpm workspaces). Keep the brief's folder structure and add `packages/shared/`.

### 4.1 Data model (starting point; every table has RLS)
`profiles`, `provider_profiles` (service_type, kyc_status, vehicle info, is_online), `provider_locations` (PostGIS point, updated_at), `vehicles`, `saved_places`, `service_requests` (type, status, pickup, dropoff, fuel_type, litres, price, otp, timestamps), `request_events` (audit trail of status changes), `payments`, `payouts`, `ratings`, `notifications`, `pricing_rules`, `zones`, `support_tickets`.

RLS principles: customers see only their own requests; providers see only requests assigned or offered to them; admin via role check; KYC documents in private storage with per-owner policies. No `using (true)` on sensitive tables. RPC functions `security invoker` unless documented.

---

## 5. THE 5+ THIRD-PARTY INTEGRATIONS (the brief's "5 API keys", interpretation B)

| # | Service | Used for |
|---|---|---|
| 1 | Google Maps Platform (or Mapbox) | Maps, geocoding/places autocomplete, directions and distance |
| 2 | Razorpay | Customer payments (UPI, cards), provider payouts |
| 3 | Firebase Cloud Messaging | Push notifications (job offers, status updates) |
| 4 | MSG91 | SMS OTP for provider phone verification and job-start OTP |
| 5 | Resend (or SendGrid) | Email receipts/invoices and admin alerts |
| 6 | Google Identity (OAuth) | Login |
| 7 | Swiggy Builders Club (MCP: Food, Instamart) | Food and grocery ordering. Approval-based, see 5.1 |

Rules: all keys in env/secrets only. Each integration is wrapped behind an interface with a **mock implementation** used by unit and E2E tests. Razorpay in **test mode** for all CI. Server-side secrets (Razorpay secret, MSG91 key, service role) live only in Edge Functions / CI secrets, never in the web or mobile bundles. Razorpay webhooks are verified by signature.

### 5.1 Swiggy Builders Club integration (Food + Instamart)

**What it actually is (verified from Swiggy's own Builders Club pages):** Swiggy exposes **MCP servers** for Food, Instamart and Dineout (18+ tools, e.g. `search_restaurants`, `get_restaurant_menu`, `update_food_cart`, `place_food_order`, `track_food_order`). Access is **by application and approval (invite-led)**. It is not an open, instantly-available free API key. I have not confirmed that it is free, so do not assume pricing or terms.

**What I (the human) will do:** apply for access. **What you do:** prepare the application content in `docs/SWIGGY_INTEGRATION.md`: who we are, use case, an architecture overview, redirect URI(s), static IP/gateway details, and a security contact. Swiggy requires these.

**How you build it:**
- Put it behind an interface, e.g. `FoodCommerceProvider`, with a **mock implementation** and recorded fixtures. Build and test everything against the mock first.
- Build the real adapter **only after** I provide credentials and docs. Do not guess tool schemas or auth flows beyond what Swiggy's official docs say. Read the docs once access exists and record the findings in `docs/SWIGGY_INTEGRATION.md`.
- All Swiggy calls go **server-side** (Edge Function or gateway). Swiggy tokens and user-linking tokens are stored encrypted server-side and never reach the web or mobile bundle.
- Customers link their Swiggy account through Swiggy's documented authorization flow. Add the redirect URIs to the allow-lists for both the Pages and Vercel hosts.
- **Static IP problem:** Swiggy asks for static IP ranges or gateway IPs. Supabase Edge Functions and Vercel do not give fixed outbound IPs. Flag this in `PROJECT_STATUS.md` as a decision/blocker and propose a small fixed-IP gateway (a tiny VPS or similar) that Edge Functions call. Do not build it until I decide.

**Swiggy's rules you must obey in the UI and code:**
- Show Swiggy attribution wherever Swiggy services appear. Never hide or rebrand Swiggy ("Powered by Swiggy" or similar per their attribution guidelines).
- Show prices, availability and delivery times exactly as Swiggy returns them. Never mark up or misrepresent.
- No scraping beyond the API, no reselling or sharing access, no competitive benchmarking.
- Treat Swiggy transaction data as governed by Swiggy's terms; store the minimum needed.
- The landing page and store listings must not claim Swiggy food/grocery delivery until access is approved.

---

## 6. HOSTING AND DEPLOYMENT

| Part | Where |
|---|---|
| Web (test pipeline + demo) | **GitHub Pages** (required by the brief; Selenium runs against this live URL) |
| Web (production-style) | **Vercel** |
| Backend | Supabase (separate **test** and **production** projects) |
| Android | APK built in GitHub Actions; Play Store later |
| Test reports | GitHub Pages under `/reports/latest/` and `/reports/history/build-NNN/` (per the brief) |

Implementation requirements for dual hosting:
- Vite `base` comes from env: `VITE_BASE=/<repo>/` for Pages, `/` for Vercel. No hardcoded paths.
- Routing must survive deep links on both: hash routing, or a `404.html` fallback for Pages and `vercel.json` rewrites for Vercel.
- Add `vercel.json` (SPA rewrite, security headers: CSP, X-Content-Type-Options, Referrer-Policy, frame protection).
- Vercel connects to the repo for auto-deploys; production env vars set in Vercel, never committed.
- Supabase Auth redirect allow-list includes both hosts (Section 3).
- Document both deploy paths and the cutover plan in `docs/SETUP.md`. A report publish must never delete the app, and an app deploy must never delete the reports.

---

## 7. MASTER UI/UX DESIGN PARAMETERS

**Experimental Editorial x Conversion-Driven x Motion-Rich**

### 7.1 Philosophy
Create a distinctive, premium, visually memorable, production-ready product. It must combine:
- High-conversion landing page architecture
- Experimental graphic design
- Editorial typography
- OP Art and optical illusions
- Risograph textures and print imperfections
- Dithering, halftones and bitmap aesthetics
- 3D wireframe renders and abstract SVG graphics
- Sophisticated interactions and meaningful motion design

It must feel intentionally art-directed, **not like a generic AI-generated template.** No purple-gradient-on-white, no stock card grids, no default shadcn look left unstyled.

### 7.2 Reference library (study patterns, treatments, interactions, compositions; never copy whole sites)
- Animation: motion.dev, animejs.com, animista.net
- Components: ui.shadcn.com, uiverse.io
- Creative inspiration: dribbble.com, hoverstat.es, siteinspire.com, minimal.gallery, darkmodedesign.com, httpster.net, bestwebsite.gallery, designmadeingermany.de, republi.sh
- Landing pages: landing.love, land-book.com, onepagelove.com, lapa.ninja
- Typography: fontsinuse.com, collletttivo.it, deathoftypography.com

If you have browsing, actually study these and record in `docs/DESIGN_NOTES.md` which specific patterns you borrowed from where. If you cannot browse, say so and work from the direction below.

### 7.3 Visual design direction

> NOTE TO ME (not the agent): the "VISUAL DESIGN" section of my original parameters came through empty. The defaults below are placeholders derived from the philosophy above. Replace this block if I have a specific palette/type/layout in mind.

**Palette (print-inspired, high contrast).** Define as design tokens (CSS variables on web, shared token file for mobile):
- Paper `#F1EDE2` (off-white base), Ink `#111111`
- Riso Fluoro Orange `#FF4B1F`, Riso Blue `#2D3BFF`, Riso Yellow `#FFD400` as sparing accents
- Dark theme: ink background, paper text, same accents. Support light and dark.

**Typography (editorial).**
- Display: a characterful editorial face, large and tightly set (e.g. Instrument Serif, or an open-source face from collletttivo.it). Oversized headlines, mixed with outline/stroke type for emphasis.
- Body/UI: a clean grotesk (e.g. Inter Tight, Geist) for legibility.
- Mono accents for data, prices, timers, OTPs (e.g. JetBrains Mono / Space Mono).
- Use a defined type scale and font loading with `font-display: swap`. Self-host fonts.

**Graphic language (use each deliberately, not everywhere).**
- **OP Art / optical illusion:** moire stripes, concentric rings, warped checkerboards via SVG/CSS, used as hero backgrounds, section dividers and the "searching for a provider" animation.
- **Risograph:** grain noise overlay, slight misregistration (offset duplicate layers using `mix-blend-mode: multiply`), imperfect ink edges, two-colour overprint effects.
- **Halftone / dithering / bitmap:** ordered (Bayer) dithering and halftone dot patterns on images and gradients, via SVG filters or a canvas/WebGL shader. Hero imagery should be dithered rather than plain stock photos.
- **3D wireframe:** a low-poly wireframe tow truck and jerry can in three.js (or react-three-fiber), slowly rotating and responding to pointer/scroll. Lazy-load, landing page only, with a static SVG fallback.
- **Abstract SVG:** route lines, map-pin glyphs, road/arrow motifs drawn as animated SVG paths.

**Layout.** Editorial grid with deliberate asymmetry, oversized type, thin rules, visible grid/crop marks, numbered sections. Break the grid on purpose, but keep content readable.

### 7.4 Landing page (conversion architecture)
Order: Hero (one-line value prop + primary CTA "Get help now" + Continue with Google) -> live-coverage/ETA proof -> How it works in 3 steps -> Services (Tow, Fuel, plus Food and Groceries only when `ENABLE_SWIGGY` is on) -> Transparent pricing preview -> Trust and safety (verified providers, OTP handshake, live tracking) -> Become a provider CTA -> FAQ -> Final CTA -> Footer. Sticky bottom CTA on mobile. One primary action per viewport. Social proof only if real; otherwise omit rather than invent numbers.

### 7.5 Motion (meaningful, not decorative)
- Use Motion (motion.dev) on web; Reanimated/Skia on Android. Anime.js acceptable for SVG path/timeline work.
- Motion must communicate state: provider approaching, status transitions, price updating, button press feedback, page/route transitions, scroll-linked reveals on the landing page.
- Respect `prefers-reduced-motion` (and the OS equivalent on Android): replace motion with instant or fade transitions.
- Keep animations transform/opacity based, 60fps target, no layout thrash.

### 7.6 Hard UX constraint: this is an emergency app
A stressed person on the roadside, possibly at night, on a weak network, must be able to request help in under ~30 seconds. Therefore:
- The **art-directed expressiveness lives on the landing page, marketing surfaces and delight moments** (loading, searching, success). The **request flow, tracking, payment and provider job screens stay high-contrast, large-target and simple.**
- Touch targets at least 48dp (Android) / 44px (web). Text contrast WCAG AA minimum. Visible focus states. Clear loading, empty, error and offline states.
- Mobile-first. Works on low-end Android devices and 3G/4G. Do not let effects block interaction.

### 7.7 Performance and accessibility budgets
- Landing page: LCP under 2.5 s on throttled mobile, JS bundle split, 3D and heavy shaders lazy-loaded, images dithered at small sizes.
- Lighthouse targets: Performance 85+, Accessibility 95+, Best Practices 95+.
- Semantic HTML, labelled inputs, keyboard navigable, screen-reader labels on mobile.

### 7.8 Mobile adaptation
Share tokens, copy and components' logic across platforms. Not every web effect ports to React Native; reproduce the look (grain, halftone, riso colours, editorial type) with Skia/images, and drop the 3D wireframe in favour of an animated SVG/Lottie equivalent if performance suffers. Log this in `docs/DESIGN_NOTES.md`.

---

## 8. TESTING, CI/CD, REPORTING, LOAD, SECURITY

Follow the client brief exactly for all of the following (do not summarise or shortcut):
- 100+ unique test cases (target 160+) with IDs like `WEB-FUNC-014` / `AND-UIUX-007`, cataloged in `docs/TEST_CASE_CATALOG.md`.
- Selenium (headless Chrome, **against the live deployed URL, never localhost**), Appium 2 + UiAutomator2 on an emulator in CI.
- Unit tests (Vitest / Jest), validation, UI/UX, navigation/smoke.
- k6 load test: 100 VUs, 1 minute, report RPS and min/avg/max/p95/p99, error rate. Test Supabase project only.
- Security: Semgrep, Trivy, Gitleaks, dependency scan, non-destructive ZAP baseline. Fail the build **only on Critical**.
- Reports: Excel (`Automation_Test_Report.xlsx`), self-contained HTML report, Markdown summary, GitHub Job Summary, artifacts uploaded with `if: always()`, reports published to `/reports/latest/` and `/reports/history/build-NNN/`.
- Deployable-status gate (READY / READY WITH WARNINGS / NOT READY) with thresholds in a single config file.

**App-specific additions to the test plan:**
- Job state machine: every legal and illegal transition (unit + integration).
- Provider matching: nearest-provider selection, timeout cascade, no-provider case.
- Pricing: tow and fuel calculations, zone rules, rounding, surge.
- RLS: customer cannot read another customer's requests or a provider's KYC docs; non-admin cannot reach admin data.
- Payments: Razorpay test-mode success, failure, and webhook signature verification.
- OTP: correct, wrong, expired, retry limits.
- Test-only auth path is absent in production builds (assert this).
- Selenium and Appium use mocked Maps/payment/SMS providers or sandbox modes.
- Swiggy: all tests use the mock provider and fixtures. **CI never places a real Swiggy order.** Test the flag-off case (Swiggy screens and landing copy hidden, app fully working), cart totals matching returned prices, attribution visible on every Swiggy screen, and token storage staying server-side.

---

## 9. SECURITY RULES (non-negotiable)
- No `service_role` key or any private key in `web-app/`, `mobile-app/`, Git history or logs.
- RLS on **every** table; storage buckets private by default; KYC and proof photos accessible only to the owner and admin.
- Edge Functions validate the JWT and all input. Rate-limit OTP and request-creation endpoints.
- Provider live location is visible only to the customer of an active job and admin, and stops being shared when the job ends.
- Treat KYC data and phone numbers as sensitive personal data (India's DPDP Act applies): collect the minimum, add a privacy policy screen/link, support account deletion.
- `.env` never committed; maintain `.env.example` with placeholders. Run Gitleaks before the first commit.
- Never run load tests, DAST or destructive tests against production.
- Swiggy credentials and linked-user tokens: server-side only, encrypted at rest, never logged, rotated on exposure.

---

## 10. REPO STRUCTURE
Use the brief's structure (Section 4 of the brief) and add:
```
packages/shared/        # types, validators, API client, tokens, i18n
docs/DESIGN_NOTES.md    # design decisions + references actually studied
docs/PROJECT_STATUS.md  # live handoff file for any agent (Section 13)
docs/SWIGGY_INTEGRATION.md  # application content, findings from official docs, mock/real status
vercel.json
AGENTS.md
```

---

## 11. PHASES (finish each Definition of Done before the next)

0. **Scaffolding:** monorepo, lint/format, `.gitignore`, `.env.example`, folder structure, `AGENTS.md`, `ASSUMPTIONS.md`. *DoD: one-command install, no secrets in Git.*
1. **Supabase foundation:** migrations (PostGIS, all tables, RLS), seed data (test only), Google provider configured, test and prod projects. *DoD: schema applies from migrations alone, RLS on every table, anon key can't read others' rows.*
2. **Design system + screen inventory + API inventory:** tokens, type, components, motion primitives, `SCREEN_INVENTORY.md` (46 screens x 3+ tests each), `API_INVENTORY.md`, `DESIGN_NOTES.md`. *DoD: design system documented; every screen mapped.*
3. **Auth + roles:** Google sign-in on web and Android, role onboarding, provider phone OTP, test-only auth path.
4. **Landing page** (full art direction, conversion architecture, performance budgets). *Build this early; it sets the visual bar for everything else.*
5. **Fuel flow end to end** (customer + provider + realtime + payment) as the pipeline-proving slice.
6. **Tow flow** (pickup/drop-off, distance pricing).
7. **Provider side complete:** KYC, online/offline, job offers, live location, earnings, payouts.
8. **Admin panel.**
9. **Swiggy food and groceries (behind `ENABLE_SWIGGY`):** interface + mock + 6 screens first; real adapter only after approval and credentials. *DoD: works fully on the mock; flag off hides everything cleanly; attribution present.*
10. **Remaining screens, notifications, support, settings, polish.** *DoD: all 46 screens reachable on both platforms (Swiggy ones when the flag is on); both apps build.*
11. **Unit and validation tests**, coverage threshold 70% lines.
12. **Selenium + Appium suites,** load test, security review.
13. **Reporting, CI/CD, dual deploy (Pages + Vercel), report publishing, deployable-status gate.**
14. **Docs and handoff:** README, `SETUP.md` (local + CI + Google OAuth + Vercel), troubleshooting. *DoD: a new developer can run everything from SETUP.md alone.*

---

## 12. HARD RULES (copy these into AGENTS.md)
1. Never commit secrets. Never put server secrets in client bundles.
2. Never test against localhost in CI; never load-test or DAST production.
3. Price, matching and state transitions are decided server-side.
4. The emergency request flow stays fast and simple; art direction must not harm usability, accessibility or performance.
5. Every test has a unique ID; tests are independent; test data comes from seed scripts.
6. Do not invent requirements. If something is ambiguous, log an assumption in `docs/ASSUMPTIONS.md` and flag it in the next status report.
7. Do not claim anything passed without running it.
8. Keep the app name, city, currency, `ENABLE_FUEL_DELIVERY` and `ENABLE_SWIGGY` configurable.
9. Never guess third-party API behaviour (especially Swiggy). Read official docs, or build against a mock and say so.
10. Keep `docs/PROJECT_STATUS.md` current after every task. Before stopping for any reason (including a usage limit), update it first.

---

## 13. PROGRESS AND HANDOFF PROTOCOL (so any other agent can continue instantly)

I will switch between agents (Codex, Antigravity, OpenCode and others) when usage limits hit. A new agent starts with **zero memory**, so the repo itself must carry all context.

**The file:** `docs/PROJECT_STATUS.md` is the single source of truth for "where are we". Keep it short, scannable and accurate. `AGENTS.md` must tell every agent to read it first.

**Rules:**
1. Create it in Phase 0 using the template below.
2. Update it **after every completed task** and **before stopping for any reason**. If you sense you are running low on budget or context, stop starting new work and update it immediately.
3. The top section, **RESUME HERE**, must always let a new agent act within one minute: what is half-done, the exact next action, and the exact command to run.
4. Be specific: file paths, function names, command lines, env var names (never values). No vague lines like "worked on auth".
5. Never record a task as done unless you ran and verified it. Mark unverified work as "built, not verified" and say why.
6. Commit with clear messages after every meaningful chunk, including the updated status file, so Git history backs up the notes.
7. Record decisions (what, why, alternatives rejected) so the next agent does not relitigate them. Record dead ends so they are not retried.

**Template for `docs/PROJECT_STATUS.md`:**
```
# PROJECT STATUS
Last updated: <date/time> by <agent/tool name>

## RESUME HERE
- Current phase: <n, name>
- Half-finished work: <file paths + what is missing>
- Exact next action: <one concrete step>
- Command to verify state: <e.g. pnpm test, pnpm dev>

## Phase checklist
| Phase | Status (not started / in progress / built-not-verified / done) | Notes |
(one row per phase 0 to 14)

## Screens status
| Screen ID | Name | Web | Android | Tests mapped |

## Done and verified (with how it was verified)
## Built but NOT verified
## Next steps (ordered, most important first)
## Blockers and things I (the human) must provide
(e.g. Google OAuth client IDs, Supabase keys, Razorpay test keys, Swiggy approval, static IP decision, app name, palette)

## Decisions log (decision, reason, alternatives rejected)
## Known issues / dead ends
## How to run everything (install, dev, test, build, deploy)
## Environment variables required (names only, no values)
## Session log (newest first): date, agent, what changed
```

---

## 14. START NOW
1. Complete Step 0 (read everything, create `AGENTS.md`, `docs/ASSUMPTIONS.md` and `docs/PROJECT_STATUS.md`).
2. Execute Phase 0 and Phase 1.
3. Report status, then ask me for anything blocking: the app name (if I have one), Google Cloud OAuth client IDs, Supabase test and prod project credentials, Swiggy Builders Club application/approval status, and any specific design palette/type choices.
