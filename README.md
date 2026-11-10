# Plate Machining Cost Estimator

A React + Vite single-page app for estimating the machining cost of rectangular plates. Enter plate dimensions, choose material, machining accuracy, finish and grinding options, and get a live, itemised cost breakdown.

The app is being built up into an online plate-ordering tool — see [`docs/implementation-plan.md`](docs/implementation-plan.md) for the roadmap.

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

## Getting started

```bash
npm install
npm run dev      # web on http://localhost:3000, API on http://localhost:3001
```

The dev script runs both Vite and the Express API (with `--experimental-sqlite`) concurrently. The Vite dev server proxies `/api` to `localhost:3001`.

Build for production (serves the built SPA from the API process):

```bash
npm run build
npm run start    # NODE_ENV=production, serves dist/ on port 3001
```

### Default accounts

On first run the API creates an empty SQLite database at `server/data/app.db` and seeds two accounts:

| Role     | Email            | Password      |
|----------|------------------|---------------|
| admin    | `admin@local`    | `Admin@123`   |
| customer | `customer@local` | `Customer@123`|

Override any of these with `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CUSTOMER_EMAIL`, `CUSTOMER_PASSWORD` (and `JWT_SECRET`, `PORT`) environment variables. `server/data/` is git-ignored and holds the database and JWT signing secret.

## Project structure

```
index.html
vite.config.js
package.json
server/
  index.js                 Express app, static dist serving, error handler
  db.js                    SQLite schema, seed, transactions, audit log
  auth.js                  login/register/logout/me, JWT cookie, guards
  orders.js                CRUD, repricing, acceptance numbering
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
      OrderHeader.jsx        order number, date, entered by
      PlateTabs.jsx          plate switcher and remove action
      PlateForm.jsx          size + same-as-first choice + machining options
      OrderActionsBar.jsx    "Add another plate" / "Order complete, please quote"
      OrderSummary.jsx       all plates with line totals and order total
      OrderReviewModal.jsx   final review and JSON export
  utils/
    costingCalculator.js     pricing formulas and unit constants
docs/
  implementation-plan.md    roadmap and data model
```

## Status

**Phase 1 (multi-plate order flow) and Phase 2 (backend, login, saved orders) are complete.**

- Authentication: email + password, JWT in an httpOnly cookie, roles `customer | clerk | admin` (clerk is reserved for a future phase).
- Persistence: SQLite via Node's built-in `node:sqlite` (`DatabaseSync`), no external database or paid service.
- Orders are saved to the database on submit and receive an acceptance number in the format `PM-YYMM-####`.
- Orders remain editable while `payment_status = UNPAID` and status is `DRAFT / QUOTED / ACCEPTED`.
- Customer dashboard: "Edit last order" (locked once processed/paid), "Enter new order", and "Payment sent, attached proof" — uploads a receipt (JPG/PNG/WEBP/GIF/PDF, max 5 MB) linked to the order; status moves to "proof submitted" and the order stays editable until payment is verified.
- Quote details on screen can no longer be selected/copied; the JSON export button was removed.
- The 3D plate preview and the `three.js` dependency were removed to keep the app lightweight.

Still to come (see `docs/implementation-plan.md`): payment proof upload and verification, quotation PDF, WhatsApp/email dispatch, and the admin back-office panel. The review step still offers a JSON export of the order.

## Notes

The original hand-written reference photos and OCR output are kept locally and are not part of this repository (see `.gitignore`). Their contents are transcribed into `src/components/ReferenceViewerModal.jsx` and `src/utils/costingCalculator.js`.
