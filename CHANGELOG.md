# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-11-29

### Added

- **Admin back office** at `/admin/orders`: newest-first order table with search and status/payment filters, create-on-behalf-of-customer, edit, soft-delete and order status transitions.
- **Payment approval workflow**: admins can view/download receipts and approve or reject them from the order table or the proof modal. Approval sets `orders.payment_status = PAID` and `payments.status = VERIFIED`; rejection returns the order to `UNPAID` with a reason.
- **Free quotation sharing** after submission: `wa.me` WhatsApp link, `mailto:` email link and copy-to-clipboard. No paid API, API key or third-party subscription is required.
- **Customer contact field**: optional WhatsApp phone number on registration and `PATCH /api/auth/me`; the order form now defaults "Order entered by" to the signed-in user.
- **Admin-only API** in `server/admin.js` for listing, creating, updating, deleting, approving payments and changing order status.
- **Cross-platform production entry point** (`server/start.js`) so `npm run start` works on Windows.
- This changelog.

### Changed

- Replaced the dark glassmorphism UI with a simple mechanical-engineering **drafting-sheet theme**: paper background, fine grid, thin technical borders, square corners and monospace dimensions.
- Order serialization now includes customer name, email and phone so the admin table can show who placed an order.
- README and implementation plan now describe phases 1–3 as complete and document the no-paid-services approach.
- Visible payment wording standardised to **"Approve payment"**; the underlying endpoint remains `/api/admin/orders/:id/verify-payment` and stored statuses are unchanged.

### Fixed

- `npm run start` no longer depends on POSIX-only inline `NODE_ENV=production` syntax.
- Removed the duplicate `borderRadius` style warning in `Header.jsx`.
- Added missing styles for `dash-user-name` and `plate-error`.

### Verified

- `npm run build` passes.
- API smoke test: admin login → create order for a customer → submit → status change → customer proof upload → admin approval (`PAID`) → delete.
- Customer accounts receive `403` from admin endpoints.
- Browser check confirmed the new theme renders with no console errors.

### Still to come

- Optional server-side WhatsApp/email dispatch if a paid provider is chosen later.
- Quotation PDF generation.
- Clerk role.
