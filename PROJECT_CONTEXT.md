# Admin project context

Project: D:\app\srcvscode\ecommerce_admin (not a Git repository)

## Latest task: dedicated NÉORA admin login

User requested a designed login page for the admin. Implemented a full-page
NÉORA entry with violet/navy brand panel, CSS illustration, clear email/password
form, show/hide password, Caps Lock hint, busy/error/success states, light/dark
theme and single-column small-screen layout. Existing public Auth login and
password-reset request/confirm APIs and sessionStorage access-token handling
remain unchanged. No remember-password storage or new backend endpoint.

App AdminEntry gates the entire workspace before sign-in, including persisted
demo mode. Login switches to live overview; scope provider still chooses the
permitted page. Logout/401 returns to the dedicated login and unmounts private
workspace content. Demo remains available in the topbar after authentication.
Existing OWNER session retained; browser review used a separate new Chrome tab
at http://localhost:5173, no real login/reset request submitted. Checked desktop
light/dark, recovery request form, 400% zoom single-column layout. Restored zoom
100% and original dark theme; login preview tab remains open, original OWNER tab
untouched. Fixed missing text space when the mobile headline hides its linebreak.

83 React tests pass (6 new login gate/session/credential-request cases, updated
existing returns navigation test); TypeScript/lint/production build pass.
Evidence: frontend .dart_tool/admin-login/{tests.log,lint.log,build.log}.
Changed admin: src/App.tsx; components/admin/AdminPage.tsx, AdminSignIn.tsx,
AdminLoginPage.tsx, AdminLoginPage.css; tests/AdminLogin.test.tsx and
LiveReturnsPage.test.tsx; README.md; docs/api-coverage.md; PROJECT_CONTEXT.md.
No Flutter/backend source/API/business-data changes, service restart, agents,
commit or PR. External writes use exact-path SHA256 edit.cjs guards. Required
clean-code-context skill remains absent; supplied continuity workflow followed.
No task blocker. Main acceptance remaining coverage below is unchanged.

## Previous objective: main OWNER acceptance

Updated 2026-12-24. User reset their own password and logged in OWNER. Main
Android API35 app/admin flow PASSED (6m28s): selected-cart checkout, fulfillment,
COD130000/events, review/admin reply, return/manual refund100000, support reply,
single-QA-customer announcement/read. Real OWNER actions through browser UI;
only generated QA CUSTOMER credentials used in scripts/native test. Never mint
OWNER tokens or reset their password. No actual payment/carrier/push.

QA run d620443f367f, product QA-d620443f367f (ID
d3445d9a-a887-48b2-a37c-cc60af9a1ec7), default-warehouse10 then9 after delivery.
23 customer/privacy API checks passed: actual JPEG upload/snapshot, ownership
and anonymous denials, COD/refund/cart/inbox. OWNER viewed private ticket photo
on24Dec continuation. Manual QA COD order created in OWNER UI, cancelled by QA
buyer API: CANCELLED/payment VOID, available9, cart preserved, ADMIN/MANUAL_ORDER.
Keep tagged business/audit records. QA product hidden, category hidden, voucher
and flash sale draft/off; customer listings exclude all QA items.

Fixed resource-loader stale rows/errors, private-photo lifecycle, admin recovery
UI (user completed it), Sidebar OWNER label and UTC report date serialization.
77 React +TS/lint/build pass;11 PostgreSQL Order/Customer report tests pass;
20 targeted Auth/OWNER/reset passed earlier. Historical216backend/417Flutter and
isolated E2E are earlier evidence, not rerun full suites now. Reports verified
in actual UI: UTC date text, COD130000/refund100000. Only Order/Customer JARs
replaced after guarded backup; no new migration/seed/reset.

Current runtime differs from old manifest: current processes use bootRun
on8080-8086; admin5173, real API mode and OWNER session confirmed in Chrome.
Do not stop/restart these or rerun old upgrade/deployment scripts using stale
PID metadata. Catalog V11/Order V7 already deployed (38 migrations/64 tables).
Fresh5-DB backup before QA was restore-verified:
frontend .dart_tool/main-owner-acceptance/backup-20261223T193431Z.
Pre-QA row hashes compared across64 tables after fresh restore into5 guarded
reference DBs: business rows unchanged;1 transient password-reset challenge
cleaned up, no reversal. Reference DBs removed by exact name/OID guards. Main7
UP,5173 proxy matched,33 public products, warehouse totals/holds match, ledger/
payment/integrity checks pass. OWNER settings/audit/self-role guard observed.
Remaining main coverage: staff permission writes, secondary-warehouse transfer,
activating/redeeming QA promotions, banner/config writes. Do not claim100%.
See frontend MAIN_ACCEPTANCE_REPORT.md for exact coverage.

Native test integration_test/main_owner_acceptance_test.dart requires explicit
E2E_MAIN_ACCEPTANCE=true and QA guards. User-owned Pixel_6_API_35:5554 stays running.
Task-created .e2e package removed; normal installed app/AVD5554 preserved.
Current normal APK rebuilt outside this continuation at18:06 and differs from
old backup; aapt confirms com.ecommerce.app.ecommerce_fe / NÉORA. Kept newer
artifact, no overwrite. Never distribute ignored test APK/private fixtures.
Evidence: frontend .dart_tool/main-owner-acceptance/{native-main.log,
customer-privacy-results.json,manual-cancel-results.json,reports-tests.log,
admin-tests.log,report-deploy.log,preservation-results.json,current-integrity.log,
current-health.json,hidden-fixture-results.json,android-cleanup.json}; private
files must never be printed/shared.

No agents/commits/PRs. Preserve unrelated dirty work. clean-code-context skill
absent at repo/Codex-home paths; follow supplied continuity rules directly.
Backend/admin external edits use exact-path SHA256 guards (edit.cjs), no tree copy.
Saved context is not permission for new external actions.

## Objective and implemented result

User authorized implementing missing internal admin APIs and connecting existing
React UI, preserving NÉORA and purchasing logic. User confirmed no FCM/APNs;
prioritize in-app notifications. Main integration is implemented. No phone push,
automatic financial actions, carrier integration, loyalty or mock analytics.

App.tsx lazy routes live Categories, Customers, Storefront and Moderation pages,
alongside Products/Inventory/Promotions/Orders/Returns/Settings/Reporting. Demo
routes remain separate. Live nav says Nội dung & Thông báo; HTML title NÉORA Admin.
Own profile/inbox, full products/variants/stock, order timeline/exact COD and
manual return/refund evidence integration from preceding tasks remain.

New api/adminPlatform.ts types raw JDBC snake_case rows and camelCase write
payloads; authorized shared adminHttp/session retained. New PlatformControls
RecordForm/ConfirmAction/PrivatePhoto, platformForms helpers, CatalogImages,
StaffManagement, FinancialReport, OrderNote and LowStockNotice. Public image URL
resolver handles relative catalog URLs against configured API origin, no token.
Private photo blobs use Bearer, abort and revoke on unmount/session switch.

New pages: LiveCategoriesPage has CRUD/tree/order/visibility; LiveCustomersPage
uses real registration directory/search/pages (not order-derived CRM), OWNER
edit/note/lock; LiveModerationPage handles admin review status/reason/shop reply
and support ticket threads/status/priority/private images/idempotent reply.
LiveStorefrontPage has scheduled banner visibility, public images/config and
manual draft/confirm/send/cancel in-app campaigns. No scheduled dispatch worker.

LiveProductsPage now upload/publication consent + ordered gallery1–8, soft
archive/restore. Backend refuses repeated IDs/bytes, private sources, archiving
bound images or active/reserved products. productInput accepts relative public
catalog path so later metadata edits retain uploaded cover. Category must exist.
LivePromotionsPage supports constrained PUT and archive DELETE; used vouchers or
allocated sales cannot be rewritten. Source old read-only LiveReviewsPage remains
for compatibility/tests; App routes live to LiveModerationPage. LiveCatalogPage
and old order-derived customer reporting also remain unused by new live routes.

Settings includes OWNER staff grants to existing account, scopes OWNER,
OPERATIONS,CATALOG,SUPPORT, enable/revoke and audit reads. Backend enforces
scope/active/current token version per request across services; no pretending
role controls are client-only. Other scopes may see403 on unrelated menus.
LowStockNotice reads actual storefront threshold and active variant quantities.
Reporting adds server receipt/refund reports, UTC max366days, excludes legacy
unverified COD; does not label order value or COD-minus-refunds as profit.

## Limits and next step

API mapping/operational caveats: docs/api-coverage.md and backend
docs/admin-platform-api.md. Returns execution stays manual records, not bank
transfers/carrier automation or stock restocking. Confirm retention/operational
rules before adding those. Real-admin acceptance can now use dedicated test data.
Manual order creation and multiple warehouses are complete; first OWNER setup
is complete as described above. Remaining: loyalty; editorial/outfit CMS;
traffic/cost/profit/bank reconciliation; phone
push/scheduling; e-payment/carrier integration and real-time chat/AI styling.

Current follow-up also changed Sidebar.tsx and tests/OwnerSidebar.test.tsx. Earlier changed paths: src/hooks/useAdminResource.ts; src/components/admin/PlatformControls.tsx, AdminPage.tsx, AdminPasswordReset.tsx; src/api/adminRecovery.ts; tests/AdminResourceIsolation.test.tsx, OwnerManagement.test.tsx, AdminRecovery.test.tsx; docs/api-coverage.md; PROJECT_CONTEXT.md.
