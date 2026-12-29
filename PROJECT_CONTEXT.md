# Admin project context

Project: D:\app\srcvscode\ecommerce_admin (Git root; API-only admin published)

## Current task completed: browser QA and API-only admin published

User explicitly authorizes separate QA browser acceptance then commit/push and
exact GitHub CI, preserving main data and login. No agents. Skill unavailable
at required paths; supplied continuity rules followed. Computer Use skill read;
DOM browser connector unavailable, Sky operated own Chrome profile only.

Task backend ignored pointer .local-runtime/admin-api-only/current.txt owner
c517d040a8e34f0d95067fd30948c319. Prior dirty mock cleanup retained, plus concurrently
completed real-data audit fixes/docs now preserved/reviewed: CSV dataScope,
ProductImage URL reset, gallery parent reload, quick-navigation tab release.
Snapshot refreshed and whole local CI rerun150tests/21files,0skip/fail, ESLint/TS,
3 guards, staging+production and development QA builds passed.136 relevant
source/test/config/tool files matched canonical hashes before publication.

Real Chrome QA accepted retired-key removal without reading, theme migration,
session/receipt/unrelated-key preservation, same-tab reload, public product
identity from QA DB, all12 read pages, empty/503/retry, CRM BUSINESS/ALL/QA and
actual2/1-row CSV files, API quick search. SUPPORT menu/settings respected API
scope, CUSTOMER admin/access403, signed-out demo preference no bypass. Final
snapshot browser confirms OWNER and both quick-nav tab fixes. No business write
attempt (proxy read-only), no main security/permission change. Separate fixtures
only (ports19780-19786/19880/19992/browser15173-15176); no main credential copied.
Window/session interruptions and phase/raw evidence limits documented honestly
in docs/admin-browser-acceptance.md. Earlier audit report remains separate.

Baseline after QA: normal app install/all persistent data,68business tables/cart,
original sessions,.env,7main JVMs/health and existing Flutter APKs preserved.
Native QA Chrome closed. All owned browser/backend ports, JVMs, containers,
source/build/dependency copies, profile/downloads and credentials removed; no
empty locked directories remain. Three scoped commits pushed to main:
33193dc API-only cleanup, da9d79f regression fixes, a7ac93f acceptance docs.
Admin CI52575610527 succeeded for exact a7ac93f5750161ce43637163d14292c2eb2219a2:
actual logs150tests/21files,0skip/fail, lint/types/report guards, staging/production
builds and report/artifact uploads all passed. No CI code fix required.

Final read-only comparison after push preserves normal app/install/persistent
files/wallets,68business tables/cart,.env,7main JVMs/health and canonical Flutter
APKs. Every original server session retained;1 natural consumed_at update has
active successor,2 new legitimate rows. No stale token restoration. Existing
browser tabs/profile/storage never accessed. No main deployment/app restart or
backend commit/push in this task; user's pending backend docs stay separate.

This final handoff update is documentation-only. Exact final remote head and
its hosted CI, original3 commits, preservation and cleanup receipts are under
backend ignored .local-runtime/admin-api-only/current.txt, final.json and the
admin-commits/admin-final-push/admin-runs/admin-jobs files. Reconcile those
receipts when continuing; do not treat earlier CI as proof for a newer SHA.
No remaining QA/deploy/publishing blocker. Next recommended separate task:
account-scoped profile/notification preferences, then bounded catalog paging.
Saved context grants no further push/deploy/security changes.
## Latest task: full real-data admin audit completed

User requests auditing all admin screens/functions with actual backend data.
Preserve prior uncommitted mock-removal changes below, COD/manual delivery,
main runtime DB/accounts/sessions/services. No agents/commit/push/deployment.
Required clean-code-context file still absent; direct continuity rules followed.
Fresh backend CI passes325 tests/74 suites/0skip/fail, Checkstyle and7 JARs.
Final frontend CI passes150 tests/21 files/0skip/fail, ESLint, all TypeScript,
3 report guards and staging/production builds. Main chunk298.75kB. Fixes:
customer CSV now preserves dataScope across pages; ProductImage resets failed
state on URL change; gallery save reloads parent product list/cover; explicit
tab change clears quick-navigation target in promotions/storefront. Regression
files: ReportScope, ProductImage, CatalogGallery, QuickNavigation. Both pinned
tab cases failed before source fix and passed after.

Ran7 fresh CI JARs18080-18086, owned tmpfs PG/Redis/Kafka, seeds disabled,
generated credentials and no .env/main DB. Actual APIs verified category/product/
variant/image/gallery, stock adjustment/idempotency/transfer, customer note/VIP/
points, voucher quote/manual COD/inventory confirmation, fulfillment/receipt/
timeline, review/reply/moderation, ticket/reply/status, return/refund cap, banner/
storefront/campaign/inbox read, profile/staff/grants/denials/reports/audit.
React App in jsdom with actual fetch (no mock API responses) passes8 integration
cases:12 screens/all tabs, product edit and DB reread, order/return detail,
OWNER/OPERATIONS/CATALOG/SUPPORT, quick navigation and global palette editor.
Real global-search test uses size1 to prove hidden later-page row found with
filtered totals/summary for orders, warehouse stock, matrix and customers.
Harness needed corrected expected403/date-only ETA/report path/empty-body and
selectors; no backend product bug found. Auth rate limiter correctly returned429;
independent role fixture reset only registration counters in owned Redis namespace.

Native Chrome confirms logged-in OWNER and34 real products/33published. Browser
DOM connector unavailable; native tab shared with user. Initial unrelated-tab
screenshot was automatically rejected, safe admin navigation succeeded. Full
coverage above is React/jsdom+HTTP, not full native-browser visual E2E. Flutter
assets/... images have no web assets in admin: honest placeholders, public
catalog URLs supported. No production/external-provider validation.

Stack fully cleaned: stdin closed, so verified exact parent/PID/JAR before
stopping7 launcher/JVM pairs; Java wrapper exits caused benign cleanup race,
then verified all audit ports closed and removed3 exact owner-labeled containers.
Receipt .admin-audit.local/cleanup.json. Main5173/8080-8086 PIDs unchanged,7health
UP. Source backend untouched; external backend PROJECT_CONTEXT/prioritized-
roadmap edits appeared concurrently, leave alone (plus existing hs_err log).
Evidence/scripts/logs remain ignored .admin-audit.local; fixture credentials
are disposable and removed after shutdown. Report docs/admin-real-data-audit.md,
README/api-coverage link it. Next: user review/reload; no deploy/push/blocker.

## Previous task: remove runtime mock data completed

User requests removing mock data from admin entirely. Started from clean Git
root; repository now has newer session/QA/environment/CI work than the earlier
demo-parity task. Preserve those features. clean-code-context remains absent at
repository/Codex-home paths; supplied continuity workflow followed. No agents.

Removed src/data/mockData.ts, all11 demo page components, demo CommandPalette,
productArt/artPresets. AdminContext now contains presentation/navigation/theme/
toast state only; removed sample records/actions/persistence and dataMode API.
App routes only to live pages, Sidebar/Topbar use real UI/permission controls.
AdminAccessProvider always checks authenticated scope (no demo bypass), returns
null scope while signed out. Shared KPI/chart no longer invent sparkline or
previous-order series; prevOrders required from report. Badge/types pruned to
live uses. API adapters, QA/business scope, session refresh/form recovery and
backend data unchanged.

On app mount remove only legacy velacart_admin_state_v1/admin_data_mode keys;
never read/deserialize those records. Migrate theme to neora_admin_theme while
keeping prior preference; preserve all auth/receipt/session and unrelated keys.
Updated affected login/returns tests, added ApiOnlyWorkspace regression tests
for cleanup/preservation, stored-demo permissions, disabled storage, Ctrl+K and
honest charts. All144 React tests across18 files pass (0skip/fail); full local
node tools/ci.mjs passes ESLint, app/test/CI TypeScript,3 report guards, Vitest
and staging+production builds. Main JS about298.75kB, down from prior505.53kB.
Standard dist rebuilt successfully. Final marker audit covers87 source files and
28 JS/HTML files in each dist/staging/production build,0 sample-data/selector/
identity matches. No synthetic previous-order fallback remains; graph/KPI tests
verify actual series and empty states. Git whitespace check passes.
README/API coverage/returns/demo reference docs updated; historical evidence
retained. No push, backend edits/API calls, login/browser storage operations,
dependency install or runtime restart performed. Browser cleanup runs only on
next app load. Results in ignored .ci-reports and .remove-mock.local.
Next: user reloads admin to apply code and retire old sample storage. No blocker.

## Previous task: CI pushed and hosted Actions verified

User explicitly authorized CI commits/push to both repositories and fixes for
failing workflows. Initial admin CI commit5c50ac84966b66d656848b5a9f1d749713495bae
pushed main; GitHub Admin CI run52295759543 completed success on Ubuntu24.04:
actual logs138 tests/17 files/0skip/fail, ESLint/TS and staging+production builds;
report/build upload also passed. Backend674d00d/run52295758870 passed307 tests,
Checkstyle/7JARs and owned-container cleanup. No functional fix was necessary.
https://github.com/Imitoralog02/ecommerce_admin/actions/runs/52295759543
Documentation follow-up records first hosted results; exact final pushed commit/
run is in backend ignored .local-runtime/ci-publish/runs-final.json and final
reply. Standard Git credential reused only in memory, no printed/stored tokens.
No agents, deploy, local dependency install/build, browser/storage/API login or
runtime restart during publication. Backend unrelated backup work excluded from
CI commits. No account/branch/security setting changed. Prior no-push/no-hosted
statements below are historical, superseded by current authorization/results.
## Current task: isolated browser acceptance and publication

User now explicitly authorizes browser QA of the API-only/mock-cleaned admin,
then scoped commits/push and exact GitHub CI, retaining current data and login.
This supersedes prior no-push notes below. No agents. clean-code-context absent
at repo/home paths; direct continuity workflow followed. Computer Use skill
read; Browser Use connection unavailable, use Sky with own Chrome profile.
Do not touch existing browser tabs/auth/storage or normal Android app.

Initial source captured under backend ignored .local-runtime/admin-api-only/
current.txt.37 changed/untracked paths include mock cleanup plus2 related fixes:
ProductImage resets failure when path changes; customer CSV includes selected
QA/ALL dataScope on every page. Preserve all. Isolated source snapshot CI passed
147 tests/19 files,0skip/fail, ESLint/TS,3 report guards and staging/production
builds; separate development build for loopback browser QA also passed. Existing
canonical dist/node_modules/Vite/session remain untouched by these builds.

Browser QA uses own user-data-dir and four loopback origins for synthetic
OWNER/SUPPORT/CUSTOMER/signed-out sessions. Auth/catalog/customer/order/Redis/
Kafka data are empty-fixture resources only; first default QA port collision
was refused without stopping another process. Current fixture uses19780-19786,
19880/19992, browser15173-15176. Never grant/change real staff/security settings.
Fixture permissions/records initialized by CLI only on owned QA DBs. Browser
proxy blocks business mutations; only read pages/search/export/error recovery.
Seed retired malformed prototype keys, old dark theme and session/receipt/
unrelated sentinels on QA origin; verify only retired keys removed, never read.
No main passwords or tokens copied into QA. Actual browser acceptance pending.

Next: finish real browser cases, update acceptance docs, review exact source
hashes, commit cleanup separately from2 fixes, push main and check exact CI.
Capture read-only main preservation after and clean only task-owned resources.
No main app update/backend rollout authorized in this task.
## Latest task: admin CI implemented and locally verified

User authorizes backend/admin CI with test/lint/build and isolated data, retaining
current sessions. Separate admin Git root, clean at start; no agents/push/deploy.
clean-code-context absent; supplied continuity workflow followed. New workflow
.github/workflows/ci.yml, tools/ci{,-report,-report.test}.mjs, vite.ci.config.ts,
vitest.ci.config.ts and tsconfig.ci.json; .gitignore adds .ci-reports/.ci-dist,
README/docs/ci.md describe contract. No package.json/lock, runtime/session source,
Vite dev config or backend URL/security changes; live browser untouched.

Node24 + npm ci uses exact lockfile. Runner ESLint/TypeScript(app/test/CI config),
Vitest default/JSON/JUnit reports, rejects zero/skip/todo/fail and incomplete
assertions, allowOnly=false/passWithNoTests=false, staging+production builds.
CI envDir=false ignores local dotenv, fixed /api/v1, existing fetch mocks/jsdom
storage ensure no real API/login. SHA-pinned official checkout/node/artifact,
contents read, no retained credential, push/PR/manual, cancel stale branch runs,
7-day reports always and successful builds only. No deployment/secret needed.

Actual local verification used filtered disposable source copy under backend
.local-runtime/ci-admin-run (excluded all dotenv/.git/node_modules/runtime), npm
ci installed218 packages,138 Vitest tests/17 files and3 Node report guards pass,
ESLint/TS and staging+production builds pass. Actual checkout node_modules/Vite config were not reinstalled/restarted. Both workflow files pass checksum-verified official
actionlint1.7.12. Existing main chunk505.53kB warning retained, not suppressed.
Final source preservation verified in backend:68 tables stable, accounts/carts/
5DB OIDs/.env and7 backend listener PIDs unchanged;1 natural refresh only (not
revoked, valid successor), no old session removed. Port5173 was not listening at
final read; initial availability was not captured, so do not claim Vite remains
UP. No browser/storage actions or runtime restart were performed. Disposable npm
checkout removed; CI source and reports retained. Backend default datasource/
Redis also point to CI, mail/Kafka/internal URL fallbacks fail closed.
Backend separately passes307 Java tests +Checkstyle/7JARs with fresh PG/Redis,
no main DB. No GitHub-hosted run observed: files must be committed/pushed to each
repo before Actions runs. Required branch checks are owner configuration, not
automatically changed. Canonical admin docs/ci.md; backend docs/ci.md and ignored
.local-runtime/ci-acceptance hold evidence. Final preservation/fixture cleanup is
recorded in backend context; do not copy its private baselines into this project.
## Latest task: Vite environment configuration completed

User has no HTTPS staging/production endpoints or upload keystore; requested
templates and setup instructions. Completed client/build configuration only;
no deployment, production key generation, database changes or app install.
Flutter uses APP_ENV/API_BASE_URL defines and dev/staging/production flavors.
Dev preserves base package and refresh storage key; staging uses .staging.
API/images share origin; nondev HTTPS/nonlocal and matching env required.
Cleartext dev only, devRelease blocked, release has no debug signing fallback.
Ignored key.properties/ANDROID_* secrets provide separate upload signing.
Admin Vite modes validate API/page HTTPS, same-origin /api/v1 deployment default,
server-only API_PROXY_TARGET, separate nondev session storage keys.

Observed checks:435 Flutter tests/analyze,9 runner guard tests,138 admin tests,
lint/TS/staging+production builds pass;13 Gradle env/URL/signing matrix checks.
Real devDebug/stagingDebug and productionRelease builds pass. Temporary release
certificate verified via apksigner, cleartext/package metadata checked; temporary
key removed, artifact not installed or for distribution. QA debug build after
release restores integration_test registry and normal dev APK hash. Standard
Flutter CLI regenerates plugin registry; no SDK/generated source workaround.
Normal emulator UID10213/all8 file digests unchanged; legacy APK untouched.
No normal-app stop/uninstall/reinstall. Native business checkout not rerun.

Canonical docs/environments.md, backend docs/environments-and-android-signing.md.
Evidence backend ignored .local-runtime/environments, exact-file hash guards;
unrelated dirty work preserved. No agents/commit/PR. clean-code-context absent,
direct continuity rules followed. Remaining: actual HTTPS endpoints/upload key,
staging device smoke, deployment/backend hardening/SMTP/ops/CI; iOS schemes and
signing require macOS and are not covered by this Android verification.

## Previous task: admin refresh, form recovery and server logout completed

User requested expired-session handling while typing, refresh rotation and
server logout. Existing Auth endpoints/algorithms/TTL unchanged; no migrations,
JAR replacements or permission writes. Auth backend adds one isolated HTTP test.

Admin sessionStorage holds access+refresh pair/expiry/actor+scope, no passwords
or form body/localStorage. useAdminSession now yields a stable logical handle,
not a raw Bearer: all private API calls go through adminHttp to resolve current
access. Proactive30-second-early/focus/401 refresh is singleflight per epoch;
rotate does not remount forms. Explicit401 retries once with original body/key;
network/5xx/403 never auto-retry writes. Abort/stale epoch fencing prevents old
responses, login completions or late rotated tokens from restoring old sessions.

Invalid refresh blocks/hides/inerts workspace with reauth overlay; fields remain
RAM-only. Same actor AND verified scope resume same handle; different actor/scope
replaces workspace and drops private forms. Escape/Ctrl+K cannot close underlying
editor. Legacy access-only sessions bind actor/scope through /admin/access and
can reauth once to enable refresh; no stored legacy refresh can be recovered.
Logout removes UI/request state immediately and revokes latest refresh, including
late rotation; offline/unconfirmed revocations keep tab-scoped retry queue and
explicit retry notice. Closing tab loses that queue; no false remote guarantee.

Existing server logout contract is refresh-only: old access JWT retains its TTL,
other devices unaffected. Do not claim immediate per-session access revocation.
Reset/staff security-version protections unchanged. SessionStorage is not XSS-
proof; BFF/cookie/CSP and per-device access revocation are separate future scope.

Checks:131 admin React/API/workflow tests pass (26 new), TS/lint/build/diff pass;
37 Auth tests pass/no skip on disposable PG, including HTTP rotated refresh
logout/repeat/reject and other-device survival/accessTTL. Real product editor
preserves unsaved name across reauth incl Escape; no auto-submit. Main Gateway
QA CUSTOMER-only smoke login/rotate/logout/replay rejection/other-session/admin403
passes; all account.users row hashes unchanged and all newly issued QA refreshes
revoked.7healthUP/admin5173 HTTP200. No OWNER token access/login/logout or role
changes; no authenticated OWNER visual claim. Production build has existing
main chunk warning ~504kB, non-blocking. Flutter runtime untouched.

Main changed paths: src/api/{adminSession,adminHttp,adminOrders}.ts,
hooks/useAdminSession.ts, auth/AdminAccessProvider.tsx, App.tsx,
components/admin/{AdminSignIn,AdminPage,AdminSessionBoundary}, LiveReturnsPage
logout; tests/AdminSession.test.ts,AdminSessionUi.test.tsx and login fixtures.
Receipt keys remain actor-scoped; no form PII draft persisted. Tab reload/close
does not restore editor body; only prior receipt key recovery exists.

Canonical docs/admin-session-lifecycle.md and backend counterpart. Evidence
backend ignored .local-runtime/admin-session, exact-file SHA256 manifest/original
backups. No agents/commit/PR. clean-code-context absent, direct continuity rules
followed. Next remaining P2: release configs, backend hardening, SMTP, ops/CI.

## Previous task: five P1 fixes completed

User authorized all five P1 fixes, Auth first. Backend Auth now commits account
and session atomically; password reset increments security_version and revokes
refresh, with user-row locking before login/refresh to prevent reset races.
Home uses real public catalog without waiting for session restoration or sending
Bearer; failed reload retains only previously successful data. History stores
up to50 real snapshots on device, revalidates catalog, tolerates offline data,
removes hidden products, migrates old IDs and fences late responses after clear.

Reports/order search/CRM use BUSINESS/QA/ALL, default BUSINESS. Additive AuthV9,
OrderV8, CustomerV9 reporting.test_accounts classifies exactly two dedicated QA
CUSTOMER accounts across3 DBs, not name patterns. BUSINESS2 orders/COD0 and
QA4 orders/1 delivered/COD130000/refund100000 are current all-time totals;
period filters still apply. All old evidence/financial/audit rows retained.

Checks: Auth36+Order65+Customer62=163 backend tests/no skips, Flutter426 tests
and analyze/debug APK pass, Admin105 tests and TS/lint/build pass. Fresh5-DB
backup restored/verified, old66-table rows compared: no missing rows, all old
account/business/money/stock/audit data unchanged. Only normal session changes.
Auth8081/Order8084/Customer8086 deployed new JARs with guarded PID/start/hash;
other4 processes retained. All7 UP, admin5173 proxy matches Gateway. CUSTOMER
report403 and anonymous401 verified,33 public products, QA fixtures hidden.
Normal APK install-r on emulator5554 preserves storage/session; native Home
visible. No full native checkout rerun after P1, no physical/iOS test; no OWNER
session extraction/reset. Main report totals verified SQL, controller/React
contracts tested in isolation, not new live OWNER report visual acceptance.

Canonical evidence: backend docs/p1-fixes.md and ignored .local-runtime/p1-fixes.
No agents/commit/PR. No old runtime manifest reuse. clean-code-context skill
absent at supplied paths; directly supplied continuity workflow followed.
Next scope: remaining P2 release/operations work in backend prioritized-roadmap.

Changed src/components/admin/ReportScopeSelect.tsx; api/adminOrders,
adminWorkspace,adminReturns; admin/BusinessDashboard,FinancialReport,
LiveOrdersPage,CustomerHistory,LiveCustomersPage,LiveReturnsPage; tests/ReportScope.
Selectors forward same scope to COD/refund pairs, stats/history/paging and CSV.
Preserve unrelated dirty changes; SHA256-guarded exact-file staging in backend
.local-runtime/p1-fixes/admin-manifest.json. No admin auth lifecycle changes.

## Previous task: four admin acceptance groups completed

All4 requested groups now accepted on main. User performed staff writes in
OWNER UI; automated checks used only existing QA other account credentials via
Gateway8080, never OWNER tokens or database permission writes. Main sequence:
CUSTOMER→SUPPORT→CATALOG→OPERATIONS→CUSTOMER. SUPPORT ticket/voucher allowed,
staff/stock/banner/report/order-create denied; CATALOG stock/banner allowed,
support/voucher/report/staff denied; OPERATIONS report allowed, stock write and
support/catalog/staff denied. Prior ADMIN access tokens were still unexpired
and immediately returned401 after each change/revoke, including remote service
policies. Old CATALOG/OPERATIONS refresh tokens also returned401. Fresh CUSTOMER
can read /me and public config; all7 representative admin routes return403.

Post-revoke Auth backup restore comparison passed: same QA account enabled as
CUSTOMER; only security_version(+4)/updated_at changed. All3 other accounts,
including OWNER, exactly unchanged. Audit has exactly grant SUPPORT, change
CATALOG, change OPERATIONS, revoke, all performed by active OWNER. Temporary
reference DB removed by exact name/OID guard. No persistent QA admin access.

Other3 groups verified earlier in this task remain complete: QA stock transfer2
out/back (default9→7→9, QA0→2→0, held0); voucher100000→99000 and one sale90000,
same-key retry/cancellation/paymentVOID/restored quota+stock/cart; QA banner
draft→public HOME/9999→hidden; public config5→6→5 and original contacts restored.
QA warehouse empty/inactive, voucher/sale off, product hidden,33 public products.
Retain QA CANCELLED orders and immutable audit; no real payment/shipping/messages.

Earlier checks in this same task:34 backend tests/no skips (31 PostgreSQL,3
unit),101 React +TS/lint/build pass. This continuation adds actual main staff
HTTP checks (44 detailed requests for change/revoke, plus SUPPORT), audit and
restore verification; did not rerun those unchanged suites. No production
source/API/migration/deployment change. Vite5173 had been restarted; backend7
retained. Preserve normal Android app/AVD; no native rerun in this continuation.

Fresh5-DB backup and66-table post-QA preservation/integrity checks are recorded
in backend .local-runtime/admin-acceptance. New evidence: staff-results.json,
staff-watch.log,staff-preservation-results.json. Private tokens/QA fixtures/dumps
must never be printed/shared. Details: backend docs/admin-acceptance.md and
frontend MAIN_ACCEPTANCE_REPORT.md. No agents/commit/PR/reset/seed. Required
clean-code-context skill absent; supplied continuity workflow followed.

No blocker for these4 groups. Further scope: physical phone/iOS/camera and
separately agreed integrations; do not imply all business/domain features exist.

## Previous task: demo layout and functional parity

User requests that ALL live admin layouts/functions match the detailed demo.
User answered the provider clarification: KEEP COD and manual shipping, plus
previous in-app-only notifications. No third-party payment/carrier/push work.
Audit of demo/live pages completed; implementation scope/checklist is in
docs/demo-parity.md. Preserve all existing dirty work, real data and OWNER session.
No agents authorized. clean-code-context skill remains absent at supplied paths;
use the directly supplied continuity workflow.

Implemented live dashboard/analytics with actual COD, previous-period series,
product/category/area summaries; order tabs/date filters, bulk per-order COD,
CSV and printable internal sheet; product table/grid, real stock/delivered units,
sorting and bulk publication; global multi-warehouse stock matrix; customer
directory groups, order stats/history, manual membership/points with audit and
idempotent retries; category tree; voucher KPIs/filter/progress and flash-sale tab;
banner phone preview/reorder/state; campaign composer with real recipient picker;
review stars/global search/stats and ticket chat drawers; grouped settings;
permission-aware live Ctrl+K, quick actions and own notifications. Keep real data.
Shared LiveTools, bounded explicit exports and CSV formula escaping are added.

Backend staged edits: .demo-parity.local (ignored), exact SHA256 guarded apply.
New CatalogWorkspaceController, WorkspaceReportsController, CustomerWorkspace-
Controller (Auth), ModerationWorkspaceController (Customer); Auth V8 creates only
membership/event tables. Existing Order search gains date/customer/payment and
tab counts. CATALOG gets only GET exact aggregate /orders/product-sales permission.
Checks completed: all101 React tests across13 files, TypeScript production build
and ESLint pass. Main bundle493.67kB; live search/toolbar loaded separately.
32 targeted PostgreSQL tests across10 suites pass, zero skips, on generated
disposable DBs; four service bootJars built. New tests cover global summaries,
date boundaries/zero-fill/verified COD, exact scope, banner stale order, separate
holds and concurrent/reopened point requests. Detailed scope/limits are in
docs/demo-parity.md and backend docs/admin-workspace-api.md.

Deployed fresh JARs: Auth8081/Catalog8082/Order8084/Customer8086. Gateway8080,
Cart8083/Notification8085 unchanged. Auth V8 ran after verified pg_dump backup;
account count/role/enabled/security_version compare unchanged. Auth refreshed
once more for durable membership receipt lookup, preserving other6 listeners.
All7 services UP, admin localhost:5173 HTTP200; new APIs reject anonymous calls.
Initial/runtime plans, backup metadata and results in ignored .demo-parity.local;
all PID plans are historical now and MUST NOT be rerun. No main business data
was modified for verification, no seeds, agents, commits or PRs.

Computer-use skill read for native Chrome checks. Observed sample UI and changed
source to API; browser then showed login (credentials not entered/submitted).
Live authenticated visual acceptance remains unverified. Browser left at login.
Next: user signs in at localhost:5173, reviews live pages. No code/runtime blocker.
Missing source data (device/funnel/profit/bank) remains explicitly unsupported;
manual membership does not include automatic earning/redemption/churn prediction.

## Previous task: server-wide order and warehouse search

User requested applying order/stock search and filters across all data. React
now sends keyword/status to GET /admin/orders and keyword/stockFilter to new
GET /admin/warehouses/{id}/stock/search. The latter searches all variants within
the selected warehouse. Filtering happens before server pagination; summaries
and total counts cover all matches, not the loaded page. No fetch-all loop.
Forms keep draft input, apply by search/Enter or status selection, reset page0
when criteria change and preserve filters on paging/refresh. Existing resource
hook aborts/ignores stale responses. Require searchScope=ALL plus summary so an
older service cannot silently present partial results as a global search.

Backend changes (separate ecommerce_be repo): parameterized PostgreSQL queries,
Vietnamese accent/case-insensitive literal search (200 chars; LIKE %,_,! escaped),
stable ordering and REPEATABLE_READ for matching page/count/summary. Order IDs,
recipient/phone/tracking; stock title/SKU/size/color, HELD/EMPTY/ALL. Warehouse
holds aggregate by variant before joining to avoid double-counting. Archived
products and ABANDONED orders stay excluded. Old warehouse stock-array endpoint
is preserved. No schema migration, seed or business mutation changes.

Changed admin paths: src/api/{adminOrders,adminWarehouse}.ts,
components/admin/{WarehousePanel,WorkspaceUi}.tsx, pages/LiveOrdersPage.tsx;
tests/{WorkspaceUi,LiveManagement,AdminAcceptance}.test.tsx;
README.md, docs/api-coverage.md, PROJECT_CONTEXT.md. Existing UI changes and dirty
work in both repos preserved. Backend source/docs edits use exact-path SHA256
guards, staged backups and logs in ignored .server-search.local. Skill remains
absent at the supplied repo/Codex-home paths; supplied workflow followed.

Checks: all90 React tests in12 files, lint and production build pass;14 targeted
PostgreSQL order-search/stock-search/admin-operation/warehouse tests passed with
zero skips on generated disposable DBs; Order/Catalog bootJars built. Source
changes add no writes to main business data. Approved runtime activation completed:
Catalog8082 and Order8084 now run the freshly built JARs (previously bootRun),
both UP; the five other service processes are unchanged. Artifact hashes/process
checks/results are in .server-search.local/{runtime-plan,deployed}.json. Do not
use stale bootRun/PID metadata to restart services. No agents, commits or PRs.
Final read-only checks: all7 health endpoints UP, admin localhost:5173 HTTP200,
both search routes reject anonymous requests (401/403), both Git whitespace
checks clean. Vite was already listening on IPv6 ::1; retained its original
process (no new preview process started). Authenticated global query correctness
was verified by PostgreSQL/controller and React contract tests, not a new OWNER
login or any main business-data mutation.
No blocker. Next: user review of the global filters in the running admin.

## Previous task: operational UI improvements

User requested a clearer admin workspace for stock reconciliation, orders and
customer lookup. Implemented a shared light/dark workspace style with stronger
text hierarchy, readable numeric columns, sticky table headers inside bounded
scroll areas, responsive filters, keyboard focus indicators and clearer active
navigation. Login and business/API contracts are unchanged.

Orders: page-scoped accent-insensitive search and status filters, scoped metric
cards, compact expandable IDs, dates, non-wrapping currency, status badges,
direct full-ID lookup through existing get-order API. Filters persist across
page changes. Detail drawer groups delivery information, line items/amounts,
notes, events and actual COD receipts. Delivered status never implies payment.
Products: search by name/code/brand/category, category/publication filters,
counts, status badges and grouped actions. Customers: existing server directory
search/pagination retained; profile/notes/access controls moved into a drawer,
with existing OWNER checks and session unmount behavior preserved.
Inventory: separate warehouse reconciliation and product-variant views;
warehouse search/held/zero-available filters, separate available/held quantities,
page-scoped metrics, bounded stock table and collapsible movement history.
Existing stock adjustments, transfers and confirmation/idempotency stay intact.

Limits: order/warehouse filtering and operational status counts apply only to
the loaded server page, explicitly labeled; customer search is server-wide;
product filters apply to the existing unpaginated product response. No new
backend filtering or aggregate endpoint was introduced.

Changed: src/Workspace.css, src/main.tsx, components/layout/Sidebar.tsx,
components/admin/{WorkspaceUi,WarehousePanel}.tsx, utils/search.ts,
pages/Live{Orders,Products,Customers,Inventory}Page.tsx;
tests/{WorkspaceUi,LiveManagement}.test.tsx. Existing dirty PROJECT_CONTEXT.md
was preserved and extended. No backend source, business-data writes, restart,
commit, PR or agents. clean-code-context skill remains absent at repo and
Codex-home paths; followed supplied continuity workflow directly.

Observed checks: TypeScript production build and ESLint passed. Final full
suite passed 88 tests across 12 files (including five operational UI cases and
the existing stock/COD/session regressions); Git whitespace check passed. Chrome
live desktop review confirmed new order table/detail and customer table in
dark/light modes. Narrow-screen CSS is implemented; visual review on narrow
viewport was not completed because Chrome was subsequently minimized.
No implementation blocker. Next step: user review of the operational screens;
future server-wide order/stock filters require backend work outside this UI task.

## Previous task: admin coverage audit

User asked which admin areas remain incomplete, still use mock data, or lack
backend APIs. Read current App routes, live pages, demo state, API adapters,
admin coverage docs, backend admin contract/source, and previous handoffs.
All 11 frontend test files passed (83 tests). No business API calls or data
mutations were made. Only this handoff was updated.

Current live routes cover overview/analytics, orders, returns, products,
categories, inventory, customers, promotions, storefront/in-app campaigns,
reviews/support, and settings. Mock records and chart series live in
src/data/mockData.ts and src/context/AdminContext.tsx, routed through the
separate demo mode. LiveReportingPage's old `customers` branch and
LiveCatalogPage/LiveReviewsPage are legacy unused components; the actual live
customer route is LiveCustomersPage and moderation route is LiveModerationPage.
README.md line about manual orders and order notes being unconnected is stale;
both are connected in current LiveOrdersPage/API.

Remaining backend/business scope: loyalty, editorial/outfit CMS, visit/funnel
telemetry and cost/profit/bank reconciliation, phone push and scheduled dispatch,
electronic payments/webhooks and carrier integration, automatic refund/restock/
exchange order, and realtime chat/SLA/AI stylist. Returns and COD records are
manual where described. Reporting overview currently fetches all order pages
in browser with a 500-page cap; needs server aggregates for scale. Product admin
list is currently unpaginated. Main environment acceptance still needs staff
permission writes, secondary warehouse transfer, activating/redeeming QA
promotions, and banner/config writes; those APIs/UI exist. Do not call these
missing APIs. No production transaction was run during this audit.

Constraints: preserve existing real business data and OWNER session; no backend
restart or main-data write for a read-only audit. Next step if requested: agree
priority among operational acceptance, server-side reporting/pagination, and
new business integrations. The requested clean-code-context skill was absent at
the repository and Codex-home paths; supplied workflow was followed directly.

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
