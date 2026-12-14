# AtowIN Roadside Assistance

Workspace for an India-focused roadside assistance app with towing and fuel delivery, plus optional Swiggy food and grocery ordering. Monorepo: pnpm, React/Vite/TypeScript web, Expo React Native Android, Supabase/Postgres/PostGIS backend, shared TypeScript package.

Read [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) before continuing and update it after every task. See `docs/ASSUMPTIONS.md` for decisions and unresolved inputs.

## Folder map

- `web-app/`: Vite frontend
- `mobile-app/`: Expo Android application
- `packages/shared/`: shared types, validators, tokens and screen registry
- `supabase/`: migrations, seed data, Edge Functions and CLI config
- `tests/`: unit, Selenium, Appium, load and security suites
- `reporting/`: CI report generation
- `docs/`: setup, inventories, assumptions, design and handoff status

## Hard rules

1. Never commit secrets or put server secrets in client bundles.
2. Never test against localhost in CI; never load-test or DAST production.
3. Price, matching and state transitions are decided server-side.
4. Emergency request flow stays fast and accessible.
5. Test IDs are unique; tests are independent and use seeded test data.
6. Log assumptions; never invent third-party API behavior.
7. Never claim a check passed unless it ran.
8. Keep name, city, currency and feature flags configurable.
9. Use mocks for integrations until official docs/credentials are available.
10. Keep `docs/PROJECT_STATUS.md` current.

## Current phase

Phases 0–4 have local artifacts; phase 5 is in progress. Most product screens remain placeholders. See `docs/PROJECT_STATUS.md` for evidence, blockers and resume command.
