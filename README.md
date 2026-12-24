# NÉORA Admin UI

React 19 + TypeScript + Vite. Project started as a VelaCart UI prototype backed by `src/data/mockData.ts` and `localStorage`. The app opens a dedicated NÉORA login page when signed out. After authentication, it has two explicit data modes in the top bar:

- **API thật** (default): uses the existing NÉORA admin APIs for products, variants/stock, promotions/flash sales, order/COD, returns and the current admin profile. It never displays sample data as backend data.
- **Dữ liệu mẫu**: preserves the original VelaCart prototype. Changes in this mode remain in the browser only.

## Admin login

Open the Vite URL (currently http://localhost:5173). Signed-out sessions see the
responsive NÉORA login page; sidebar and business screens mount after login.
Use an existing ADMIN account. Successful login selects API mode and opens the
overview or the first page permitted by the account scope. Logout or an expired
session returns to login. The sample workspace is available after sign-in.

Show/hide password, loading/errors, light/dark theme and Quên mật khẩu use the
existing Auth APIs. Passwords/codes are not saved by the app. For local recovery,
the configured development SMTP uses Mailpit; do not assume Gmail delivery.

Current API coverage is maintained in [docs/api-coverage.md](docs/api-coverage.md).
Older integration checkpoints below do not replace that coverage report.

## Run locally

Start the services in `../ecommerce_be` according to its README, including the API Gateway on port 8080. Then:

```powershell
npm install
npm run dev
```

Vite proxies `/api/v1` to `http://localhost:8080`. For a production build served from another origin, set `VITE_API_BASE_URL` to the gateway's full `/api/v1` URL before `npm run build`. The backend gateway currently permits cross-origin browser requests.

The order admin endpoint was added to `../ecommerce_be` by `integration/install-admin-orders.ps1`. Restart **order-service** and **gateway-service** after this code change; running JVM processes will otherwise return 404 for `/api/v1/admin/orders`. The staged controller is in `integration/backend/AdminOrderController.java` for review. The endpoint requires an ADMIN JWT, returns 20 orders per page, excludes `ABANDONED` markers, and does not expose internal order fingerprints.

The auth-service also has an opt-in one-time bootstrap (`integration/backend/AdminBootstrap.java`). For local development, add `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` (8–72 characters) to `../ecommerce_be/.env`, then restart **auth-service**. It creates a new ADMIN account if the email is unused. It does not promote an existing CUSTOMER account or reset an existing ADMIN password. Remove the bootstrap password from `.env` after the account has been created. Do not commit `.env`.

## Backend match

| UI in API mode | Backend contract | State |
|---|---|---|
| Products | GET/POST `/admin/products`, GET/PUT `/admin/products/{id}` | Draft creation, full edit, active/featured flags; no delete endpoint |
| Categories | GET `/categories` | Derived from active products; no standalone CRUD |
| Inventory | `/admin/products/{id}/variants`, `/variants/active`, `/stock-adjustments`, `/stock-movements` | Size/color variants, signed idempotent adjustments and ledger paging |
| Promotions | GET/POST `/admin/promotions`, PATCH `/{code}/active` | Create disabled, list conditions/limits/usage, enable/disable |
| Flash sale | GET/POST `/admin/flash-sales`, PATCH `/{id}/active` | Multiple offers/quota/dates, create disabled and confirm activation |
| Orders / COD | `/admin/orders`, `/orders/{id}/fulfillment`, `/events`, `/payment` | Actual detail/history/receipt; delivered requires exact collected amount and reference |
| Returns | `/admin/returns` plus detail/status/images | Existing private-evidence/manual-processing integration retained |
| Admin profile / inbox | GET/PUT `/me`, GET `/notifications`, PATCH `/{id}/read` | Own name/phone and own notifications only |
| Reviews | GET `/products/{id}/reviews`, public consented photos | Real counts/filter/pages; moderation/replies unsupported |
| Overview / reports / customers | Derived from existing admin orders/products/returns | Actual source data; not a complete user directory or accounting/funnel API |
| Banners/push, staff, support/moderation, advanced CRM | Missing backend contracts | Unavailable in API mode; original sample UI retained |

The backend uses NÉORA product DTOs (`title`, `pieceNumber`, `category`, `availableSizes`, `colorNames`) and an inventory collection per size/color. The sample UI uses VelaCart fields (`name`, `sku`, `categoryId`, stock by warehouse). Live forms use the backend contracts directly; sample warehouse/tier/loyalty fields are not sent to the server. Public registration still always creates `CUSTOMER`; role selection is never exposed in the browser.

Backend order statuses are `PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `ABANDONED`. Fulfillment advances only `CONFIRMED → PROCESSING → SHIPPED → DELIVERED`; `SHIPPED` requires a tracking number. The sample order-level refund actions remain local. Real returns use separate case IDs and the new live Returns page; electronic payment, manual order and order-note actions remain unconnected. The live delivery form now sends exact COD collection amount/reference with explicit confirmation.

## Checks

```powershell
npm run build
npm run lint
npm test
```

Backend compilation: `./gradlew.bat :order-service:compileJava :gateway-service:compileJava` in `../ecommerce_be`.

## Return management

Open **API thật → Đổi trả & Hoàn tiền** with an existing ADMIN account. See [returns integration](docs/returns-integration.md) for case processing, private evidence and refund recording. This records already completed external refunds; it does not initiate bank transfers, carrier pickup or inventory changes.

Verification: 48 API/workflow/component tests, TypeScript, lint and production build pass. Browser check reached the real live menu and sign-in page; authenticated updates were tested with fixtures, without changing existing customer cases.

## Complete API coverage

See [API coverage and remaining backend gaps](docs/api-coverage.md) for supported operations, stock retry rules, flash-sale quota limits, reporting scope and missing APIs. Positive writes were tested with fixtures; local proxy checks are read-only. No existing business records were changed to verify this integration.
