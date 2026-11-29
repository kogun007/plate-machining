# Plate Machining Cost Estimator

A React + Vite single-page app for estimating the machining cost of rectangular plates. Enter plate dimensions, choose material, machining accuracy, finish and grinding options, and get a live, itemised cost breakdown.

The app now includes accounts, saved orders, payment proof approval, an admin back office and free quotation sharing — see [`docs/implementation-plan.md`](docs/implementation-plan.md) for the roadmap. Version history is in [`CHANGELOG.md`](CHANGELOG.md).

## Features

- **Multi-plate orders** — add any number of plates; each new plate can inherit every parameter from plate 1 or be configured separately
- **Order header** — customer order number, order date and "order entered by"
- **Unit switching** between mm, cm, inch and m, with automatic dimension conversion
- **Material selection** – MS, EN8, Aluminium
- **Machining options** – part description (punch / cavity / back plate), accuracy (1 mm / 0.5 mm / 0.1 mm), finish (milling / shaping), chamfer, grinding (surface / rotary) and grinding accuracy
- **Itemised cost breakdown** – raw material weight, machining time, grinding and overheads
- **Order summary & review** – per-plate quotes, order total, and JSON export
- **Spec sheet modal** – printable summary of the selected plate
- **Autosaved draft** – the order is kept in `localStorage`, so a refresh does not lose it
- **Accounts & saved orders** – customer/admin roles, JWT httpOnly cookie and SQLite persistence; "order entered by" defaults to the signed-in user
- **Payment proof approval** – customers upload a receipt; admins approve or reject it from `/admin/orders`
- **Admin panel** – `/admin/orders` with filters, create-on-behalf, edit, soft-delete, proof review and status transitions
- **Free quote sharing** – WhatsApp (`wa.me`), email (`mailto:`) and copy-to-clipboard after submission; no paid provider or API key
- **Drafting-sheet UI** – light paper grid, thin technical borders and monospace dimensions

## Getting started

```bash
npm install
npm run dev      # web on http://localhost:3000, API on http://localhost:3001
```

The dev script runs both Vite and the Express API (with `--experimental-sqlite`) concurrently. The Vite dev server proxies `/api` to `localhost:3001`.

Build for production (serves the built SPA from the API process):

```bash
npm run build
npm run start    # cross-platform production entry point, serves dist/ on port 3001
```

### Default accounts

On first run the API creates an empty SQLite database at `server/data/app.db` and seeds two accounts:

| Role     | Email            | Password      |
|----------|------------------|---------------|
| admin    | `admin@local`    | `Admin@123`   |
| customer | `customer@local` | `Customer@123`|

Override any of these with `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CUSTOMER_EMAIL`, `CUSTOMER_PASSWORD` (and `JWT_SECRET`, `PORT`) environment variables. `server/data/` is git-ignored and holds the database and JWT signing secret.

## Admin panel & payment approval

Sign in with an admin account, then open **`/admin/orders`** (or click **"Admin · all orders"** on the dashboard). Customer accounts cannot access it.

To approve a payment:

1. The customer uploads a receipt using **"Payment sent, attached proof"** on their dashboard. The order shows `PROOF_SUBMITTED`.
2. In `/admin/orders`, filter **Payment status = PROOF SUBMITTED**.
3. Use the green check icon for a quick approval, or click the search icon to open the receipt and press **"Approve payment"**. Rejecting asks for a reason and returns the order to `UNPAID`.
4. Payment status (`PAID`) and order status (e.g. `IN_PRODUCTION`) are separate; set the order status from the dropdown in the same row.

After submission, the success screen offers WhatsApp, email and copy options for the quote. These use the customer's saved WhatsApp number/email and contain every plate, its options, line quote and the order total.

## Project structure

```
index.html
vite.config.js
package.json
CHANGELOG.md              version history and release notes
server/
  index.js                 Express app, static dist serving, error handler
  start.js                 cross-platform production entry point
  db.js                    SQLite schema, seed, transactions, audit log
  auth.js                  login/register/logout/me, JWT cookie, guards
  orders.js                CRUD, repricing, acceptance numbering
  payments.js              proof upload, listing, download
  admin.js                 admin-only orders API, payment approval, status changes
src/
  main.jsx
  App.jsx                  router + protected routes
  index.css
  context/
    AuthContext.jsx         auth state + login/register/logout
  lib/
    api.js                 fetch wrapper with credentials
  pages/
    LoginPage.jsx           sign-in / register tabs
    DashboardPage.jsx       3 action buttons + recent orders
    NewOrderPage.jsx        multi-plate order form, load/edit/submit
    AdminOrdersPage.jsx      admin table, filters, CRUD, payment approval, status
  hooks/
    useOrderDraft.js         reducer + localStorage draft, plate helpers
  components/
    Header.jsx               top bar and unit switcher
    DimensionInputs.jsx      length / breadth / height and presets
    MachiningOptions.jsx     material, accuracy, finish, grinding
    CostBreakdownCard.jsx    itemised cost for the selected plate
    SpecSheetModal.jsx       printable plate summary
    ReferenceViewerModal.jsx transcribed reference notes
    order/
      QuoteShare.jsx          free WhatsApp / email share links for the quote
      OrderHeader.jsx        order number, date, entered by
      PlateTabs.jsx          plate switcher and remove action
      PlateForm.jsx          size + same-as-first choice + machining options
      OrderActionsBar.jsx    "Add another plate" / "Order complete, please quote"
      OrderSummary.jsx       all plates with line totals and order total
      OrderReviewModal.jsx   final review and JSON export
  admin/
    ProofsModal.jsx         review, approve or reject uploaded receipts
    CustomerPickerModal.jsx choose a customer for admin-created orders
  utils/
    costingCalculator.js     pricing formulas and unit constants
docs/
  implementation-plan.md    roadmap and data model
```

## Status

**Phases 1–3 are complete; quotation sharing uses free self-service links instead of paid providers.**

- Authentication: email + password, JWT in an httpOnly cookie, roles `customer | clerk | admin` (clerk is reserved for a future phase). Registration and dashboard accept an optional WhatsApp number.
- Persistence: SQLite via Node's built-in `node:sqlite` (`DatabaseSync`), no external database or paid service.
- Orders are saved to the database on submit and receive an acceptance number in the format `PM-YYMM-####`.
- Orders remain editable while `payment_status = UNPAID / PROOF_SUBMITTED` and status is `DRAFT / QUOTED / ACCEPTED`. Payment approval (`PAID`) or an admin status such as `IN_PRODUCTION` locks them.
- Customer dashboard: "Edit last order", "Enter new order", and "Payment sent, attached proof" — uploads a receipt (JPG/PNG/WEBP/GIF/PDF, max 5 MB) linked to the order.
- Admin panel at `/admin/orders`: all orders newest-first with search and status/payment filters; create on behalf of a customer, edit, soft-delete, view/download proofs, approve or reject payments, and change order status (`DRAFT → … → COMPLETED / CANCELLED`).
- Quotation sharing: after submission, "Send on WhatsApp" opens `wa.me` and "Email quote" opens `mailto:`, both pre-filled with the customer order number, date, acceptance number, every plate's options and line quote, and the order total. The quote text can also be copied. No subscription, API key or background mail service is used — the user's own apps do the sending.
- The 3D plate preview and the `three.js` dependency were removed to keep the app lightweight.

Still to come (see `docs/implementation-plan.md`): automatic server-side dispatch if a paid provider is chosen later, a quotation PDF, and the clerk role. The review step still offers a JSON export of the order.

## Notes

The original hand-written reference photos and OCR output are kept locally and are not part of this repository (see `.gitignore`). Their contents are transcribed into `src/components/ReferenceViewerModal.jsx` and `src/utils/costingCalculator.js`.

## Changes record

See [`CHANGELOG.md`](CHANGELOG.md) for the full version history. The current release is **1.1.0 (29 Nov 2026)**: admin panel, payment approval, free quote sharing, the drafting-sheet UI and the cross-platform production entry point.
