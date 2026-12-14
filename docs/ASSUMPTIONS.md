# Assumptions and conflicts

- **Source conflict:** The client brief says the app idea is unknown and blocks idea-dependent work. `CODEX_MASTER_PROMPT.md` supplies the roadside towing/fuel app idea, explicitly declares itself higher priority on conflict, and directs execution through Phases 0 and 1. Following the master prompt.
- **“5 API keys” interpretation:** B, at least five third-party integrations, per the master prompt: Maps, Razorpay, FCM, MSG91, Resend, Google Identity, and optional Swiggy. Keys are not provisioned or committed.
- **Mobile stack / parity / languages:** Expo React Native, full web/Android parity, English-only v1, as specified in master prompt.
- **Product configuration:** Working name remains `AtowIN` for repository identity; app display name remains centrally configurable. Chennai is the default launch city; INR and +91 are defaults.
- **Fuel delivery flag:** `ENABLE_FUEL_DELIVERY` defaults on in test and configurable in production. Client must confirm applicable licensing before launch; no legal guidance is offered in the UI.
- **Swiggy:** `ENABLE_SWIGGY` defaults off. No real API adapter will be implemented absent official docs and credentials. Approval-led access and static outbound IP requirements remain blockers; fixed-IP gateway decision is outstanding.
- **Supabase infrastructure:** Mumbai (ap-south-1), with separate test and production projects, per master prompt. Project provisioning and Auth dashboard configuration need owner credentials/access.
- **Security:** Google OAuth is production auth; any test-only auth mechanism must be restricted to test builds/project and proved absent from production.
- **Design:** Use the prompt's print-inspired palette and editorial type direction until user supplies specific choices.
- **Repository state:** Directory was not a Git repository when work began. Initializing Git to support requested checkpoint commits.

- **Lifecycle RPC:** the request transition RPC is security definer so it can atomically update server-controlled fields and append an audit event under RLS. It validates the signed-in actor and allowed transition, and excludes the OTP hash from its return payload. This requires a database test before use.
