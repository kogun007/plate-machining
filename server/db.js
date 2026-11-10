import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, 'app.db'));
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS customer_orgs (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  phone         TEXT,
  email         TEXT,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  email           TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  phone           TEXT,
  password_hash   TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'customer',
  customer_org_id TEXT REFERENCES customer_orgs(id),
  created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id                TEXT PRIMARY KEY,
  customer_order_no TEXT NOT NULL,
  acceptance_no     TEXT UNIQUE,
  order_date        TEXT NOT NULL,
  entered_by_name   TEXT NOT NULL,
  created_by        TEXT NOT NULL REFERENCES users(id),
  customer_org_id   TEXT NOT NULL REFERENCES customer_orgs(id),
  unit              TEXT NOT NULL DEFAULT 'mm',
  status            TEXT NOT NULL DEFAULT 'DRAFT',
  payment_status    TEXT NOT NULL DEFAULT 'UNPAID',
  subtotal          INTEGER NOT NULL DEFAULT 0,
  total             INTEGER NOT NULL DEFAULT 0,
  notes             TEXT,
  submitted_at      TEXT,
  deleted_at        TEXT,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS plates (
  id                TEXT PRIMARY KEY,
  order_id          TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  seq               INTEGER NOT NULL,
  copy_mode         TEXT NOT NULL DEFAULT 'CUSTOM',
  length            REAL NOT NULL,
  breadth           REAL NOT NULL,
  height            REAL NOT NULL,
  unit              TEXT NOT NULL DEFAULT 'mm',
  material          TEXT NOT NULL,
  description       TEXT NOT NULL,
  accuracy          TEXT NOT NULL,
  finish            TEXT NOT NULL,
  chamfer           INTEGER NOT NULL DEFAULT 0,
  grinding_required INTEGER NOT NULL DEFAULT 0,
  grinding_type     TEXT,
  grinding_accuracy TEXT,
  quantity          INTEGER NOT NULL DEFAULT 1,
  unit_price        INTEGER,
  line_total        INTEGER
);

CREATE TABLE IF NOT EXISTS sequences (
  scope TEXT PRIMARY KEY,
  value INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
  id         TEXT PRIMARY KEY,
  order_id   TEXT,
  actor_id   TEXT,
  action     TEXT NOT NULL,
  payload    TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_org ON orders(customer_org_id, created_at);
CREATE INDEX IF NOT EXISTS idx_plates_order ON plates(order_id);\n\nCREATE TABLE IF NOT EXISTS payments (\n  id                TEXT PRIMARY KEY,\n  order_id          TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,\n  uploaded_by       TEXT NOT NULL REFERENCES users(id),\n  amount            INTEGER NOT NULL DEFAULT 0,\n  method            TEXT NOT NULL DEFAULT 'bank_transfer',\n  reference         TEXT,\n  file_path         TEXT NOT NULL,\n  file_name         TEXT NOT NULL,\n  file_mime         TEXT,\n  file_size         INTEGER NOT NULL DEFAULT 0,\n  status            TEXT NOT NULL DEFAULT 'SUBMITTED',\n  verified_by       TEXT REFERENCES users(id),\n  verified_at       TEXT,\n  rejection_reason  TEXT,\n  created_at        TEXT NOT NULL,\n  updated_at        TEXT NOT NULL\n);\n\nCREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id, created_at);
`);

export const now = () => new Date().toISOString();
export const newId = () => crypto.randomUUID();

/** Small synchronous transaction helper (node:sqlite has no built-in one). */
export function tx(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* already rolled back */
    }
    throw error;
  }
}

export function audit(orderId, actorId, action, payload = null) {
  db.prepare(
    'INSERT INTO audit_events (id, order_id, actor_id, action, payload, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(newId(), orderId, actorId, action, payload ? JSON.stringify(payload) : null, now());
}

/** Creates a default admin + customer on an empty database. */
export function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) return;

  const createdAt = now();

  const orgId = newId();
  db.prepare('INSERT INTO customer_orgs (id, name, phone, email, created_at) VALUES (?, ?, ?, ?, ?)').run(
    orgId,
    'Demo Customer',
    null,
    'customer@local',
    createdAt
  );

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const customerEmail = (process.env.CUSTOMER_EMAIL || 'customer@local').toLowerCase();
  const customerPassword = process.env.CUSTOMER_PASSWORD || 'Customer@123';

  db.prepare(
    'INSERT INTO users (id, email, name, phone, password_hash, role, customer_org_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    newId(),
    adminEmail,
    'Administrator',
    null,
    bcrypt.hashSync(adminPassword, 10),
    'admin',
    null,
    createdAt
  );

  db.prepare(
    'INSERT INTO users (id, email, name, phone, password_hash, role, customer_org_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    newId(),
    customerEmail,
    'Demo Customer',
    null,
    bcrypt.hashSync(customerPassword, 10),
    'customer',
    orgId,
    createdAt
  );

  console.log('[db] Created default accounts:');
  console.log(`     admin    ${adminEmail} / ${adminPassword}`);
  console.log(`     customer ${customerEmail} / ${customerPassword}`);
  console.log('     Change these with ADMIN_EMAIL / ADMIN_PASSWORD env vars.');
}
