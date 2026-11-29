# Implementation Plan: Online Plate Ordering System

> **Based on requirements specification:** [`AI_prompts_2e.txt`](../AI_prompts_2e.txt)  
> **Target Codebase:** Plate Machining Cost Estimator (React 18 + Vite 5 SPA)  
> **Target Architecture:** Modern Full-Stack Portal (React SPA + Express API + Prisma ORM + PostgreSQL/SQLite + WhatsApp & Email Integrations)

> **MVP update:** Phases 1–3 are implemented with Express + built-in SQLite (no Prisma/Postgres). Quotations are shared through free `wa.me` and `mailto:` links built in the browser, so no paid WhatsApp/email provider is required. The admin panel, payment approval and status transitions are live at `/admin/orders`.

---

## 1. Executive Summary & Gap Analysis

The current project is a frontend-only, single-page multi-plate order form with live pricing (`src/utils/costingCalculator.js`) and a spec sheet modal. It has no routing, authentication, backend, or persistent server storage.

[`AI_prompts_2e.txt`](../AI_prompts_2e.txt) transforms this calculator into an **end-to-end multi-plate ordering portal** for manufacturing customers, customer clerks, and admin teams.

```
CURRENT STATE (Single-Plate Estimator)          TARGET STATE (Online Plate Ordering Portal)
┌──────────────────────────────────────┐        ┌─────────────────────────────────────────────────────────┐
│ • 1 Plate configuration in React state│        │ • Customer Dashboard (3 Action Buttons: 6.1, 6.2, 6.3) │
│ • No multi-plate support             │        │ • Multi-plate Order Form (Plate 1, 2...n)               │
│ • No persistence (resets on refresh) │  ───►  │ • "Same as first plate" inheritance logic (3.1 vs 3.2)  │
│ • No Customer Order / Date / Clerk ID│        │ • Instant Quotation + WhatsApp & Email Dispatch (1.2/5) │
│ • No WhatsApp / Email dispatch       │        │ • Database Persistence & Order Acceptance Numbering     │
│ • No Admin Management Panel          │        │ • Admin Back-Office Panel with Descending CRUD Table    │
└──────────────────────────────────────┘        └─────────────────────────────────────────────────────────┘
```

### Detailed Requirement Mapping

| ID | Requirement in `AI_prompts_2e.txt` | Target Implementation | Impacted / New Modules |
|---|---|---|---|
| **C1** | Bottom-of-form buttons:<br>• **1.1** "Add another plate" (left)<br>• **1.2** "Order complete, please quote" (right) | Sticky bottom actions bar in the order builder. Left adds a new plate tab/card; right triggers order review and quotation dispatch. | `src/components/order/OrderActionsBar.jsx`, `src/pages/NewOrderPage.jsx` |
| **C2** | Top of form: customer order number textbox; today's date shown on the left. | Header card containing today's date (formatted `DD MMM YYYY`, read-only) and a required `customerOrderNo` text input. | `src/components/order/OrderHeader.jsx` |
| **C2A** | Another textbox after C2: "Who entered the order". Defaults to logged-in user name, but editable (clerk or admin on behalf). | `enteredByName` input field. Defaults to logged-in user's full name, editable by clerks or admin staff placing orders on behalf of clients. | `src/components/order/OrderHeader.jsx`, `src/context/AuthContext.jsx` |
| **C3** | Adding another plate shows size inputs, then **two radio buttons** with remaining parameters hidden:<br>• **3.1** "All parameters same as first plate"<br>• **3.2** "No, Want to change parameters" | Staged Plate Builder: dimensions (L × B × H) are always visible. For plate #2+, two radios appear. When 3.1 is selected, machining/grinding options are hidden and inherited dynamically from Plate 1. | `src/components/order/PlateForm.jsx`, `src/hooks/useOrderDraft.js` |
| **C4** | If customer selects 3.2, form reveals all parameters. | Conditional rendering: clicking 3.2 reveals full `MachiningOptions` panel for that specific plate. | `src/components/order/PlateForm.jsx`, `src/components/MachiningOptions.jsx` |
| **C5** | Clicking 1.2 sends full plate list with chosen options + quote for each plate via **WhatsApp** and **Email** (with order no, date, our acceptance no); saves to database. | Backend quotation engine: snapshots line items, creates unique Order Acceptance No (`ACC-YYYYMM-XXXX`), writes to DB, renders PDF quote, sends WhatsApp (Cloud API/Twilio/`wa.me`) and Email (Nodemailer/Resend). | `server/controllers/orderController.js`, `server/services/quotationPdf.js`, `server/services/notifier.js` |
| **C6** | Customer landing page shows **3 buttons**:<br>• **6.1** "Edit last order" (until payment/processed)<br>• **6.2** "Enter new order"<br>• **6.3** "Payment sent, attached proof" | Customer Dashboard (`DashboardPage.jsx`). Button 6.1 resolves to the most recent editable order (disabled with explanation if processed/paid). Button 6.2 opens new order. Button 6.3 opens proof upload modal. | `src/pages/DashboardPage.jsx`, `src/components/order/PaymentProofModal.jsx` |
| **A1** | Admin panel: table of all orders with payment status & order status in descending order (newest first) with full CRUD. | Admin Orders Portal (`AdminOrdersPage.jsx`). Descending date sorting, status filters, payment approval, order inspection, status transition, editing, and soft-delete. | `src/pages/admin/AdminOrdersPage.jsx`, `src/components/admin/OrdersTable.jsx` |

---

## 2. System Architecture & Workflows

### High-Level Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CLIENT FRONTEND (React 18 + Vite)                │
│                                                                        │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────────────────┐ │
│  │  LoginPage     │  │ DashboardPage  │  │ NewOrderPage / EditOrder  │ │
│  │  - Auth Guard  │  │ - 6.1 Edit Last│  │ - OrderHeader (C2, C2A)   │ │
│  │                │  │ - 6.2 New Order│  │ - PlateTabs (Plate 1..n)  │ │
│  │                │  │ - 6.3 Pay Proof│  │ - PlateForm (C3 / C4)     │ │
│  │                │  │                │  │ - 3D Viewer & Cost Summary│ │
│  │                │  │                │  │ - OrderActionsBar (C1)    │ │
│  └────────────────┘  └────────────────┘  └───────────────────────────┘ │
│                               ▲                                        │
│                               │ JSON API + JWT Cookies                 │
│                               ▼                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ AdminOrdersPage (A1) - Orders Table (Desc), Filters, CRUD Modals │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / REST
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        BACKEND API (Node.js + Express)                 │
│                                                                        │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌─────────────┐ │
│  │ Auth & RBAC   │ │ Order Service │ │ Payment Serv. │ │ Audit Log   │ │
│  └───────────────┘ └───────┬───────┘ └───────┬───────┘ └─────────────┘ │
│                            │                 │                         │
│         ┌──────────────────┼─────────────────┴────────┐                │
│         ▼                  ▼                          ▼                │
│  ┌───────────────┐  ┌───────────────┐          ┌───────────────┐       │
│  │ Prisma ORM    │  │ PDF Generator │          │ Notifications │       │
│  │ (Postgres/DB) │  │ (PDFKit Quote)│          │ Email & WA    │       │
│  └──────┬────────┘  └──────┬────────┘          └───────┬───────┘       │
└─────────┼──────────────────┼───────────────────────────┼───────────────┘
          ▼                  ▼                           ▼
     [Database]        [Local/S3 Store]        [Resend / Meta WhatsApp]
```

### Order Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Customer opens New Order
    DRAFT --> QUOTED: Click 'Order complete, please quote' (1.2)
    note right of QUOTED
      - Acceptance No allocated
      - Snapshot plate costs
      - WhatsApp & Email sent
      - Editable until paid or processed
    end note
    QUOTED --> PROOF_SUBMITTED: Customer uploads payment proof (6.3)
    QUOTED --> IN_PRODUCTION: Admin starts processing (locks editing)
    PROOF_SUBMITTED --> PAID: Admin verifies payment
    PAID --> IN_PRODUCTION: Admin moves to workshop
    IN_PRODUCTION --> READY: Machining completed
    READY --> COMPLETED: Dispatched / Delivered
    QUOTED --> CANCELLED: Customer / Admin cancels
```

---

## 3. Data Model & Database Schema (Prisma)

```prisma
datasource db {
  provider = "postgresql" // local dev can use "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  CUSTOMER
  CLERK
  ADMIN
}

enum OrderStatus {
  DRAFT
  QUOTED
  ACCEPTED
  IN_PRODUCTION
  READY
  COMPLETED
  CANCELLED
}

enum PaymentStatus {
  UNPAID
  PROOF_SUBMITTED
  PAID
  REFUNDED
}

enum CopyMode {
  NONE              // Plate #1
  SAME_AS_FIRST     // Req 3.1: Inherits all parameters from Plate #1
  CUSTOM            // Req 3.2: Custom machining parameters
}

model User {
  id            String       @id @default(cuid())
  email         String       @unique
  phone         String       // WhatsApp number for quotes (e.g. +91 9876543210)
  name          String
  passwordHash  String
  role          Role         @default(CUSTOMER)
  companyName   String?
  createdOrders Order[]      @relation("UserCreatedOrders")
  payments      Payment[]    @relation("UserUploadedPayments")
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
}

model Order {
  id              String        @id @default(cuid())
  customerOrderNo String        // Entered by customer (Req 2)
  acceptanceNo    String?       @unique // Generated by toolroom: e.g. PM-202611-0001 (Req 5)
  orderDate       DateTime      @default(now()) // Displayed top-left (Req 2)
  enteredByName   String        // Name of person submitting order (Req 2A)
  
  createdById     String
  createdBy       User          @relation("UserCreatedOrders", fields: [createdById], references: [id])
  
  status          OrderStatus   @default(DRAFT)
  paymentStatus   PaymentStatus @default(UNPAID)
  
  // Cost snapshots (calculated using costingCalculator)
  subtotal        Decimal       @default(0.00)
  gstRate         Decimal       @default(18.00) // 18% GST standard in India
  gstAmount       Decimal       @default(0.00)
  grandTotal      Decimal       @default(0.00)
  
  quotePdfUrl     String?       // Stored quotation PDF link
  submittedAt     DateTime?
  deletedAt       DateTime?     // Soft delete support for admin CRUD (Req A1)
  
  plates          Plate[]
  payments        Payment[]
  auditLogs       AuditLog[]
  
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([customerOrderNo])
  @@index([acceptanceNo])
  @@index([orderDate(sort: Desc)])
}

model Plate {
  id               String    @id @default(cuid())
  orderId          String
  order            Order     @relation(fields: [orderId], references: [id], onDelete: Cascade)
  seq              Int       // 1, 2, 3...
  
  // Copy mode & inheritance (Req 3, 4)
  copyMode         CopyMode  @default(NONE)
  
  // Dimensions
  unit             String    @default("mm") // mm, inch, cm, m
  length           Decimal
  breadth          Decimal
  height           Decimal
  
  // Machining Specifications
  material         String    // MS, EN8, Aluminium
  description      String    // Punch, Cavity, Back plate
  accuracy         String    // 1mm, 0.5mm, 0.1mm
  finish           String    // milling, shaping
  chamfer          Boolean   @default(false)
  grindingRequired Boolean   @default(false)
  grindingType     String?   // surface, rotary
  grindingAccuracy String?   // 0.1, 0.02
  quantity         Int       @default(1)
  
  // Price Snapshot (frozen upon Req 1.2 submit)
  rawWeightKg      Decimal?
  machiningHours   Decimal?
  unitPrice        Decimal?
  lineTotal        Decimal?
  
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt
}

model Payment {
  id           String        @id @default(cuid())
  orderId      String
  order        Order         @relation(fields: [orderId], references: [id], onDelete: Cascade)
  uploadedById String
  uploadedBy   User          @relation("UserUploadedPayments", fields: [uploadedById], references: [id])
  amount       Decimal?
  referenceNo  String?       // UTR / Transaction reference
  proofFileUrl String        // Image or PDF URL
  verified     Boolean       @default(false)
  verifiedAt   DateTime?
  createdAt    DateTime      @default(now())
}

model AuditLog {
  id        String   @id @default(cuid())
  orderId   String?
  order     Order?   @relation(fields: [orderId], references: [id], onDelete: SetNull)
  actorName String
  action    String   // ORDER_CREATED, QUOTED, PAYMENT_ATTACHED, STATUS_UPDATED, DELETED
  notes     String?
  timestamp DateTime @default(now())
}
```

---

## 4. Front-End User Experience & Component Specifications

### 4.1 Customer Dashboard (Requirement 6)
Upon login, the customer sees the dedicated primary dashboard:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  Plate Machining Toolroom                                 [User: Ravi Patel] │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Welcome back, Patel Toolworks!                                              │
│  Select an action to proceed:                                                │
│                                                                              │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌─────────────────────┐ │
│  │ 6.1 Edit Last Order  │  │ 6.2 Enter New Order  │  │ 6.3 Payment Sent,   │ │
│  │                      │  │                      │  │     Attached Proof  │ │
│  │ Last: #ORD-9842      │  │ Configure plates and │  │                     │ │
│  │ Status: Quoted       │  │ generate live quote  │  │ Upload UTR & slip   │ │
│  │ [Edit Active Order]  │  │ [Start New Order]    │  │ [Attach Proof]      │ │
│  └──────────────────────┘  └──────────────────────┘  └─────────────────────┘ │
│                                                                              │
│  Recent Orders (Last 5)                                                      │
│  • PM-202611-0012 | Ref #PO-882 | 3 Plates | ₹ 18,450 | Status: In Production│
│  • PM-202611-0008 | Ref #ORD-9842| 1 Plate | ₹  4,820 | Status: Quoted      │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### Button 6.1 Logic ("Edit last order")
- Query API for the most recent order of this customer.
- **Editable Rule:** Allowed if `order.paymentStatus === 'UNPAID'` **AND** `order.status` is either `DRAFT`, `QUOTED`, or `ACCEPTED`.
- If `order.status === 'IN_PRODUCTION'` or `order.paymentStatus === 'PAID'`, the button is disabled with a badge: *"Order #... is locked (already in production or payment verified)"*.

#### Button 6.3 Logic ("Payment sent, attached proof")
- Opens `PaymentProofModal.jsx`.
- Allows selecting the order (defaults to latest unpaid order).
- Input: Payment amount, Transaction/UTR reference number, and File Uploader (`.pdf`, `.jpg`, `.png` up to 5MB).
- On submit: sets `order.paymentStatus = 'PROOF_SUBMITTED'` and notifies admin.

---

### 4.2 Multi-Plate Order Form (Requirements 1, 2, 2A, 3, 4)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  Date: 10 Nov 2026 (Req 2) | Your Order No: [ PO-99120  ] (Req 2)           │
│  Entered By: [ Ravi Patel (Clerk)                         ] (Req 2A)         │
├──────────────────────────────────────────────────────────────────────────────┤
│  [ Plate 1 (Active) ] [ Plate 2 ] [ + Add Another Plate ]                    │
│                                                                              │
│  ┌─ Plate 1: Punch (Master Plate) ─────────────────────────────────────────┐ │
│  │ Dimensions: L: 200 mm | B: 150 mm | H: 25 mm                            │ │
│  │ Parameters: MS, 1mm Acc, Milling, Chamfer: No, Grinding: No             │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  ┌─ Plate 2: Cavity Plate ─────────────────────────────────────────────────┐ │
│  │ Dimensions:                                                             │ │
│  │ L: [ 250 ] mm   B: [ 180 ] mm   H: [ 30 ] mm                            │ │
│  │                                                                         │ │
│  │ Parameter Options (Req 3):                                              │ │
│  │  (●) 3.1 All parameters same as first plate                             │ │
│  │  ( ) 3.2 No, Want to change parameters                                  │ │
│  │                                                                         │ │
│  │ [Machining options hidden - inherits MS, 1mm, Milling from Plate 1]     │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  Order Summary: 2 Plates | Estimated Total: ₹ 14,250 + GST                   │
├──────────────────────────────────────────────────────────────────────────────┤
│  [ (1.1) Add another plate ]               [ (1.2) Order complete, quote ]   │
│         (Left Button)                                (Right Button)          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### Inheritance & State Behavior (Requirements 3 & 4)
1. **Dynamic Synchronization:** When Plate 2 has `copyMode = 'SAME_AS_FIRST'`, its machining options (`material`, `accuracy`, `finish`, `chamfer`, `grinding`) are read-only mirrors of Plate 1. If the user edits Plate 1's material from `MS` to `EN8`, Plate 2 updates automatically.
2. **Custom Overrides (3.2):** Clicking "No, Want to change parameters" immediately unhides the `MachiningOptions` panel for Plate 2, decoupling its state from Plate 1.
3. **Bottom Bar Layout (1.1 & 1.2):**
   - **Left:** `<button className="btn-secondary">Add another plate</button>`
   - **Right:** `<button className="btn-primary">Order complete, please quote</button>`

---

### 4.3 Order Submission & Notification Flow (Requirement 5)

When customer clicks 1.2 ("Order complete, please quote"):

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant UI as React Frontend
    participant API as Express API
    participant DB as Database (Prisma)
    participant PDF as PDF Engine (PDFKit)
    participant WA as WhatsApp Service
    participant Mail as Email Service (Resend/SMTP)

    Customer->>UI: Clicks "Order complete, please quote" (1.2)
    UI->>UI: Validate OrderHeader & all plate dimensions
    UI->>API: POST /api/orders/:id/submit { customerOrderNo, enteredByName, plates }
    API->>DB: Allocate Acceptance No (e.g. ACC-202611-0004)
    API->>API: Freeze price snapshots for all plates
    API->>DB: Save Order & Plates (status = QUOTED)
    API->>PDF: Generate Quotation PDF (Specs, Plate table, Costs, Acceptance No)
    PDF-->>API: Store quote PDF URL
    par Send WhatsApp
        API->>WA: Send template message + PDF link to customer's phone
    and Send Email
        API->>Mail: Send email with PDF attachment to customer's email
    end
    API-->>UI: Return 200 OK { orderId, acceptanceNo, deliveryStatus }
    UI->>Customer: Display OrderSubmittedModal with Acceptance No & Delivery Badges
```

---

### 4.4 Admin Panel (Requirement A1)

Admin URL: `/admin/orders`
- **Table sorting:** Default order by `orderDate` / `createdAt` **descending** (today's orders at the top).
- **Table columns:**
  1. `Date` (`DD MMM YYYY, HH:mm`)
  2. `Customer Order #`
  3. `Acceptance No` (`ACC-YYYYMM-XXXX`)
  4. `Customer Name & Company`
  5. `Entered By` (Shows clerk / admin name from Req 2A)
  6. `Plates Count` (e.g., 3 plates)
  7. `Total Amount` (₹ with tax breakdown)
  8. `Payment Status` (`UNPAID` / `PROOF_SUBMITTED` [with view proof link] / `PAID`)
  9. `Order Status` (`QUOTED` / `IN_PRODUCTION` / `READY` / `COMPLETED`)
  10. `Actions` (View Details, Edit, Change Status, Verify Payment, Soft Delete)

#### Full CRUD capabilities:
- **Create:** Admin can click "Create Order on Behalf", select a customer, and fill out the multi-plate order form (automatically sets `enteredByName` to the admin's name).
- **Read:** Click any row to view full plate breakdown, 3D render preview, customer contact info, and attached payment proofs.
- **Update:**
  - Status switcher modal: transition order through workshop stages.
  - Payment approver: review uploaded receipt image, approve payment, mark as `PAID`.
  - Edit order: modify plate dimensions or tolerances if customer calls to make adjustments prior to machining.
- **Delete:** Soft delete orders (`deletedAt != null`) with confirmation prompt.

---

## 5. API Contracts & Endpoints

### Authentication & User
- `POST /api/auth/login` — `{ email, password }` -> returns user session & JWT cookie.
- `GET /api/auth/me` — returns current authenticated user profile (`id`, `name`, `role`, `phone`, `email`).
- `POST /api/auth/logout` — clears session.

### Customer Orders
- `GET /api/orders/latest` — returns the customer's most recent order (used for button 6.1 edit check).
- `GET /api/orders` — list customer's past orders with pagination.
- `POST /api/orders` — creates a new order draft (`customerOrderNo`, `enteredByName`, `plates[]`).
- `GET /api/orders/:id` — returns full order details with plates and payment status.
- `PUT /api/orders/:id` — updates an existing order draft (checks if editing is still unlocked).
- `POST /api/orders/:id/submit` — **Requirement 1.2 & 5:**
  - Allocates `acceptanceNo`.
  - Freezes pricing snapshots using `costingCalculator`.
  - Generates quote PDF.
  - Sends WhatsApp message and Email notification.
  - Updates status to `QUOTED`.
- `POST /api/orders/:id/payment-proof` — **Requirement 6.3:** multipart form upload for payment receipt file (`amount`, `referenceNo`, `proofFile`).

### Admin Management (Requirement A1)
- `GET /api/admin/orders` — table list with query params `?sort=desc&page=1&limit=25&status=...&paymentStatus=...&search=...`.
- `POST /api/admin/orders` — admin creates order on behalf of a customer.
- `PUT /api/admin/orders/:id/status` — updates `orderStatus` (`IN_PRODUCTION`, `READY`, etc.).
- `POST /api/admin/orders/:id/verify-payment` — marks payment proof as verified and sets `paymentStatus = PAID`.
- `DELETE /api/admin/orders/:id` — soft deletes the order (`deletedAt = new Date()`).

---

## 6. Phased Implementation Roadmap

### Phase 1: Frontend Multi-Plate Ordering Engine (Interactive Local Demo) ✅ complete
*Goal: Implement the complete customer ordering experience without waiting for backend/database setup.*
1. **Routing Setup:** Install `react-router-dom` and configure routes (`/`, `/order/new`, `/order/:id/edit`, `/admin`).
2. **State Management (`src/hooks/useOrderDraft.js`):**
   - Manage multi-plate state: `header` (`customerOrderNo`, `orderDate`, `enteredByName`), `plates[]`, and `activePlateIndex`.
   - Implement `SAME_AS_FIRST` logic: automatically sync Plate #1's parameters to Plate #2+ until decoupled by option 3.2.
3. **UI Components:**
   - `OrderHeader.jsx`: Today's date on left (auto-formatted), Customer Order No input, "Who entered order" input.
   - `PlateTabs.jsx`: Tab navigation for switching between plates with add/remove buttons.
   - `PlateForm.jsx`: Conditionally shows dimensions -> radios (3.1 vs 3.2) -> machining options.
   - `OrderActionsBar.jsx`: Left button ("Add another plate"), right button ("Order complete, please quote").
   - `OrderSummaryModal.jsx`: Itemised breakdown for all configured plates with grand total.

### Phase 2: Customer Dashboard & Proof Upload (dashboard ✅; proof upload pending)
1. `DashboardPage.jsx`:
   - Hero action grid with buttons 6.1 ("Edit last order"), 6.2 ("Enter new order"), and 6.3 ("Payment sent, attached proof").
   - Dynamic lock status check for button 6.1 based on local storage or API.
2. `PaymentProofModal.jsx`:
   - File attachment dropzone for payment slips/UTR proofs.
3. User profile bar in `Header.jsx` showing the logged-in user and company name.

### Phase 3: Backend API & Persistence ✅ complete (SQLite via node:sqlite, no Prisma)
1. Setup `server/` directory with Express, Prisma, and SQLite (or PostgreSQL).
2. Run database migrations for `User`, `Order`, `Plate`, `Payment`, and `AuditLog`.
3. Seed sample toolroom customers, clerks, and admin users.
4. Implement JWT authentication and session middleware.
5. Create REST endpoints for order drafts, retrieval, and updating with lock checks (`UNPAID` + `DRAFT/QUOTED/ACCEPTED`).

### Phase 4: Quotation Generation, Numbering & WhatsApp/Email Dispatch
1. **Acceptance Number Engine:** Generate sequential format `ACC-{YYYYMM}-{####}` in a safe database transaction.
2. **Quotation PDF Service (`server/services/quotationPdf.js`):**
   - Generate standard A4 toolroom quote sheet containing customer order no, date, acceptance no, company details, itemized plates table, drawing summaries, and total cost breakdown.
3. **WhatsApp Integration:**
   - Primary: Meta WhatsApp Cloud API / Twilio WhatsApp API sending template message with PDF download link.
   - Fallback / Dev Mode: Direct `https://wa.me/<phone>?text=...` deep link so the feature works out of the box during development without API keys.
4. **Email Service:** Nodemailer or Resend integration delivering the formal quotation PDF as an attachment.

### Phase 5: Admin Back-Office Panel (Requirement A1)
1. `AdminOrdersPage.jsx` & `OrdersTable.jsx`:
   - Table displaying all orders in **descending chronological order** (today's orders first).
   - Filter chips: All, Pending Quotes, In Production, Payment Proofs Awaiting Verification.
2. Action Modals:
   - Status Transition Modal: Advance order from `QUOTED` to `IN_PRODUCTION`, `READY`, etc.
   - Payment Verification Modal: Inspect customer's uploaded receipt and approve payment.
   - Order Editor: Ability for admin to adjust dimensions or parameters on behalf of customer.
   - Soft Delete with confirmation prompt.

---

## 7. Edge Cases & Business Rules

1. **Plate #1 Parameter Changes:**
   - If a customer configures Plate 1, sets Plate 2 to "All parameters same as first plate", and subsequently alters Plate 1's material or grinding, Plate 2 **must update reactively** in the UI.
   - When the order is submitted (1.2), the parameters are frozen and saved as concrete rows in the database to prevent historical quote drift.
2. **Order Locking Rules (Requirement 6.1):**
   - An order is editable by a customer **only** when `paymentStatus == 'UNPAID'` **and** `orderStatus in ['DRAFT', 'QUOTED', 'ACCEPTED']`.
   - As soon as the customer uploads payment proof that gets verified, or the toolroom moves the job to `IN_PRODUCTION`, the order is strictly read-only for the customer.
3. **WhatsApp / Email Delivery Failures:**
   - If WhatsApp API is rate-limited or fails, the submission response returns a clickable WhatsApp Web link (`https://wa.me/...`) directly on the UI confirmation screen so the customer or clerk can send the quotation manually with one click.
4. **Who Entered Order (Requirement 2A):**
   - Database stores both `createdById` (foreign key to logged-in user account) and `enteredByName` (free-text string, e.g. "Suresh - Customer Clerk" or "Amit - Toolroom Admin").

---

## 8. Open Decisions & Confirmations

Before starting Phase 2 & 3, the following technical preferences should be confirmed:
1. **Database:** SQLite (fastest for local proof-of-concept, zero external setup) vs PostgreSQL (recommended for production multi-tenant deployment).
2. **WhatsApp Provider:** Do you have an active Meta WhatsApp Business Cloud API account, or should we use Twilio / local `wa.me` deep link as the initial working default?
3. **Tax & Currency:** Default is INR (₹) with 18% GST standard for Indian tooling fabrication; confirm if tax rate should be configurable.
