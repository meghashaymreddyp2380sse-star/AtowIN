# AtowIN web acceptance review · 13 December 2026

[Live application](https://atowin-resolve18.vercel.app/) · [Screenshot gallery](SITE_MAP.html) · [Admin review](https://atowin-resolve18.vercel.app/admin/providers)

## Current verification

- Customer — one wallet per account, ₹400 starting credits. SQL tests covered a tow from quote to settlement, a 5-litre fuel request for ₹120, cancellation, no-provider release and insufficient-credit rejection. Credits stay inside AtowIN. Razorpay was withdrawn from scope.
- Provider — opt-in GPS updates, active job contacts, chat, time-limited matching and automatic payout to the provider wallet. Tested nearest-first ranking with two temporary providers and a simulated 31 seconds of elapsed time. Confirmed transfer and chat visibility in a rolled-back transaction. The test used file metadata fixtures. Real GPS movement, parallel authenticated browsers and actual file uploads remain unverified.
- Admin — authenticated browser verified the request monitor, wallet, pending approval controls, fleet page, price editor, user directory and dispute page. The fleet had no live positions. No actual applicant was approved. Rechecked dark-mode contrast on cards, headings, labels and table cells.
- Selenium passed 49 deployed smoke checks. Shared and web tests passed 11/11. TypeScript and build passed. Dependency audit found 5 moderate and 1 low advisory affecting glob, minimatch, uuid and diff. No isolated hosted load target was available. No production load or active security testing ran. Android is owner-managed.
- Remaining limitations include per-provider maps instead of a consolidated fleet map, global rather than zone-specific prices, recent 100 requests in the monitor, no historic auto-assignment of legacy unpriced requests, incomplete ratings, and no full multi-browser journey. Sign-in must be tested separately with each role.

## Presentation sequence

1. Sign in as the approved provider. Select Go online, enable Share GPS and keep View and accept requests open.
2. In a second browser sign in as a customer. Choose the same service. Search both landmarks with Find on map and select the correct results. For fuel only the pickup is needed. The browser test moved the pin for Chennai Central Railway Station.
3. Check the quote against available credits, then send the request. Only the current eligible provider sees Accept request. Offers are ranked at creation, with up to six slots of 30 seconds each. A provider who goes online later needs a new request.
4. Check chat and GPS. Select On my way, generate the start code on the customer side, verify it on the provider side, upload completion proof and compare both wallets.
5. In the admin browser check the monitor and application review. The last inspection showed one approved provider and no pending applications. Approve controls only appear on submitted applications.

## Earlier baseline before dispatch and wallet updates

The following findings describe the earlier build and are retained for comparison.

### Customer

| Priority | Finding                                            | Evidence and disposition                                                                                                                                                         |
| -------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Blocker  | Phone save called an absent RPC                    | Applied migration 010. Authenticated transaction saved a valid number without changing the role. Original user’s browser submission remains unverified.                          |
| Blocker  | Quotes used an undeployed function                 | Moved web estimates to tow_quote. A Delhi test compared ₹20 × rounded kilometres with the stored fare and verified the pickup label. Admin account correctly denied a tow quote. |
| High     | Typed landmarks do not locate a pin                | Corrected tile alignment and explained pin selection. No address lookup, driving distance or nationwide location search. Default pins remain in Chennai.                         |
| High     | Request history and job progress were placeholders | Added scoped history, status refresh, cancellation and code generation. Tracking shows status only. GPS, chat, contact, invoices, ratings and saved places are incomplete.       |
| Blocker  | Payment cannot be demonstrated end to end          | Completed jobs link to checkout. Test keys and payment functions remain unconfigured. No payment ran.                                                                            |
| High     | Fuel was offered without pricing                   | Disabled by default. Fuel pricing and dispatch remain unavailable. Food and grocery routes are disabled.                                                                         |

### Provider

| Priority | Finding                                                       | Evidence and disposition                                                                                                                                                                                 |
| -------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Blocker  | No provider accounts at inspection                            | Five requests were searching. A temporary approved provider accepted a matching request in SQL. Live dispatch still needs an enrolled provider.                                                          |
| High     | Application accepted a document path without checking storage | Added a file ownership, size and extension check. Browser upload and signed document review need a real test file.                                                                                       |
| High     | Job acceptance had no working continuation                    | Added job history, arrival, code entry and photo upload. Database rejected invalid code and missing proof, then completed with temporary storage metadata. This does not validate actual image contents. |
| High     | Matching is a shared feed                                     | No nearest-provider selection, 30-second cascade, availability timeout or automatic no-provider result.                                                                                                  |
| High     | Incomplete provider tools                                     | Navigation, phone OTP, earnings and payouts remain incomplete.                                                                                                                                           |

### Admin

| Priority | Finding                          | Evidence and disposition                                                                                                                         |
| -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| High     | Monitoring and review            | Opened monitor and provider review as admin. Added filter for latest 100 rows. Full archive, live GPS map and event timeline remain missing.     |
| High     | Approval enforcement             | Temporary admin approved a submitted provider. Pending provider could not go online. Signed-out checks saw access gates on all six admin routes. |
| High     | Several routes share the monitor | Pricing editor, zone management, user management and disputes do not have distinct working screens. The fixed demo rate supersedes zone pricing. |

### Verification scope

- Initial deployed Selenium run had 46 passes and one obsolete payment heading assertion. Updated expectations for renamed screens, shared history views and unavailable fuel. Added policy routes. The rerun passed 49 checks including one primary action and 48 route checks. These include access gates, unavailable pages and placeholders.
- Supabase SQL Editor ran a transaction with three temporary auth records, authenticated role and separate user IDs. Checked phone, price, creation, customer denial of acceptance, provider enrollment, pending denial, approval, availability, open feed invocation, acceptance, arrival, code rejection and success, proof enforcement, completion and admin visibility. Rolled back fixtures. Google OAuth and Storage network uploads were outside this test.
- Web unit tests passed 9/9 and shared tests passed 2/2. Web TypeScript and Vite build passed. Android Appium stopped at missing APK_PATH. No Android parity, native install or Android OAuth result.
- Five configured external integrations, full 100+ case execution, CI reports, test-only load baseline, security review, accessibility audit and performance budgets remain unverified or incomplete. No production load or active security scans ran.
- Profile, support, settings, notifications and recovery still lack complete workflows. Screenshots are signed out and show what an unauthenticated visitor sees.
