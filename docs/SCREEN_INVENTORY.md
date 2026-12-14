# Screen inventory

> The web route inventory is generated from the shared screen registry and web router. Android maps the shared routes through a generic placeholder renderer; role flows and service interactions are not implemented. Swiggy rows are hidden behind `ENABLE_SWIGGY`; real ordering is not connected.

| ID                  | Screen                         | Route                    | Role / auth                | Key components                                    | Mapped test cases                         |
| ------------------- | ------------------------------ | ------------------------ | -------------------------- | ------------------------------------------------- | ----------------------------------------- |
| landing             | Landing                        | `/`                      | Public · no auth           | role-aware content, navigation, labelled controls | WEB-SMOKE-001, WEB-FUNC-001, WEB-UIUX-001 |
| login               | Login                          | `/login`                 | Public · no auth           | role-aware content, navigation, labelled controls | WEB-SMOKE-002, WEB-FUNC-002, WEB-UIUX-002 |
| signup              | Signup / Role pick             | `/signup`                | Public · no auth           | role-aware content, navigation, labelled controls | WEB-SMOKE-003, WEB-FUNC-003, WEB-UIUX-003 |
| phone-verify        | Phone verify                   | `/verify-phone`          | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-004, WEB-FUNC-004, WEB-UIUX-004 |
| recovery            | Account recovery help          | `/recovery`              | Public · no auth           | role-aware content, navigation, labelled controls | WEB-SMOKE-005, WEB-FUNC-005, WEB-UIUX-005 |
| session-expired     | Session expired                | `/session-expired`       | Public · no auth           | role-aware content, navigation, labelled controls | WEB-SMOKE-006, WEB-FUNC-006, WEB-UIUX-006 |
| onboarding          | Role onboarding                | `/onboarding`            | Signed in · auth required  | role-aware content, navigation, labelled controls | WEB-SMOKE-007, WEB-FUNC-007, WEB-UIUX-007 |
| error               | 404 / Error                    | `/404`                   | Public · no auth           | role-aware content, navigation, labelled controls | WEB-SMOKE-008, WEB-FUNC-008, WEB-UIUX-008 |
| home-map            | Home map                       | `/app`                   | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-009, WEB-FUNC-009, WEB-UIUX-009 |
| choose-service      | Choose service                 | `/app/service`           | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-010, WEB-FUNC-010, WEB-UIUX-010 |
| tow-request         | Tow request                    | `/app/tow`               | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-011, WEB-FUNC-011, WEB-UIUX-011 |
| fuel-request        | Fuel request                   | `/app/fuel`              | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-012, WEB-FUNC-012, WEB-UIUX-012 |
| price-estimate      | Price estimate                 | `/app/estimate`          | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-013, WEB-FUNC-013, WEB-UIUX-013 |
| finding-provider    | Finding provider               | `/app/searching`         | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-014, WEB-FUNC-014, WEB-UIUX-014 |
| live-tracking       | Live tracking                  | `/app/tracking`          | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-015, WEB-FUNC-015, WEB-UIUX-015 |
| provider-details    | Provider details / chat / call | `/app/provider`          | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-016, WEB-FUNC-016, WEB-UIUX-016 |
| payment             | Payment                        | `/app/payment`           | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-017, WEB-FUNC-017, WEB-UIUX-017 |
| trip-complete       | Trip complete + rating         | `/app/complete`          | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-018, WEB-FUNC-018, WEB-UIUX-018 |
| order-history       | Order history                  | `/app/orders`            | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-019, WEB-FUNC-019, WEB-UIUX-019 |
| order-detail        | Order detail / invoice         | `/app/orders/:id`        | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-020, WEB-FUNC-020, WEB-UIUX-020 |
| saved-items         | Saved places and vehicles      | `/app/saved`             | Customer · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-021, WEB-FUNC-021, WEB-UIUX-021 |
| kyc-upload          | KYC upload                     | `/provider/kyc`          | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-022, WEB-FUNC-022, WEB-UIUX-022 |
| verification-status | Verification status            | `/provider/verification` | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-023, WEB-FUNC-023, WEB-UIUX-023 |
| provider-home       | Provider home                  | `/provider`              | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-024, WEB-FUNC-024, WEB-UIUX-024 |
| incoming-job        | Incoming job                   | `/provider/incoming`     | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-025, WEB-FUNC-025, WEB-UIUX-025 |
| active-navigation   | Active job navigation          | `/provider/job`          | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-026, WEB-FUNC-026, WEB-UIUX-026 |
| job-completion      | Job completion                 | `/provider/complete`     | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-027, WEB-FUNC-027, WEB-UIUX-027 |
| earnings            | Earnings                       | `/provider/earnings`     | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-028, WEB-FUNC-028, WEB-UIUX-028 |
| payouts             | Payout / bank details          | `/provider/payouts`      | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-029, WEB-FUNC-029, WEB-UIUX-029 |
| job-history         | Job history                    | `/provider/history`      | Provider · auth required   | role-aware content, navigation, labelled controls | WEB-SMOKE-030, WEB-FUNC-030, WEB-UIUX-030 |
| admin-dashboard     | Admin dashboard                | `/admin`                 | Admin · auth required      | role-aware content, navigation, labelled controls | WEB-SMOKE-031, WEB-FUNC-031, WEB-UIUX-031 |
| provider-approvals  | Provider approvals             | `/admin/providers`       | Admin · auth required      | role-aware content, navigation, labelled controls | WEB-SMOKE-032, WEB-FUNC-032, WEB-UIUX-032 |
| admin-live-map      | Admin live map                 | `/admin/map`             | Admin · auth required      | role-aware content, navigation, labelled controls | WEB-SMOKE-033, WEB-FUNC-033, WEB-UIUX-033 |
| pricing-zones       | Pricing and zones              | `/admin/pricing`         | Admin · auth required      | role-aware content, navigation, labelled controls | WEB-SMOKE-034, WEB-FUNC-034, WEB-UIUX-034 |
| user-management     | User management                | `/admin/users`           | Admin · auth required      | role-aware content, navigation, labelled controls | WEB-SMOKE-035, WEB-FUNC-035, WEB-UIUX-035 |
| disputes            | Orders and disputes            | `/admin/disputes`        | Admin · auth required      | role-aware content, navigation, labelled controls | WEB-SMOKE-036, WEB-FUNC-036, WEB-UIUX-036 |
| profile             | Profile                        | `/profile`               | Signed in · role scoped    | role-aware content, navigation, labelled controls | WEB-SMOKE-037, WEB-FUNC-037, WEB-UIUX-037 |
| settings            | Settings                       | `/settings`              | Signed in · role scoped    | role-aware content, navigation, labelled controls | WEB-SMOKE-038, WEB-FUNC-038, WEB-UIUX-038 |
| notifications       | Notifications                  | `/notifications`         | Signed in · role scoped    | role-aware content, navigation, labelled controls | WEB-SMOKE-039, WEB-FUNC-039, WEB-UIUX-039 |
| support             | Help / Support                 | `/support`               | Signed in · role scoped    | role-aware content, navigation, labelled controls | WEB-SMOKE-040, WEB-FUNC-040, WEB-UIUX-040 |
| food-hub            | Food and Groceries hub         | `/food`                  | Customer · auth · flag off | role-aware content, navigation, labelled controls | WEB-SMOKE-041, WEB-FUNC-041, WEB-UIUX-041 |
| restaurants         | Restaurant search / list       | `/food/restaurants`      | Customer · auth · flag off | role-aware content, navigation, labelled controls | WEB-SMOKE-042, WEB-FUNC-042, WEB-UIUX-042 |
| menu                | Restaurant menu                | `/food/menu`             | Customer · auth · flag off | role-aware content, navigation, labelled controls | WEB-SMOKE-043, WEB-FUNC-043, WEB-UIUX-043 |
| instamart           | Instamart browse / search      | `/food/instamart`        | Customer · auth · flag off | role-aware content, navigation, labelled controls | WEB-SMOKE-044, WEB-FUNC-044, WEB-UIUX-044 |
| cart                | Cart and checkout              | `/food/cart`             | Customer · auth · flag off | role-aware content, navigation, labelled controls | WEB-SMOKE-045, WEB-FUNC-045, WEB-UIUX-045 |
| swiggy-tracking     | Swiggy order tracking          | `/food/tracking`         | Customer · auth · flag off | role-aware content, navigation, labelled controls | WEB-SMOKE-046, WEB-FUNC-046, WEB-UIUX-046 |
