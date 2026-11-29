import { Router } from 'express';
import { db, newId, now, audit, tx } from './db.js';
import { requireAuth, requireRole } from './auth.js';
import {
  fetchOrder,
  isEditable,
  parseOrderInput,
  serializeOrder,
  writePlates
} from './orders.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

const ORDER_STATUSES = [
  'DRAFT',
  'QUOTED',
  'ACCEPTED',
  'IN_PRODUCTION',
  'READY',
  'COMPLETED',
  'CANCELLED'
];
const PAYMENT_STATUSES = ['UNPAID', 'PROOF_SUBMITTED', 'PAID'];

const fail = (message, status = 400) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

function orderOrThrow(id) {
  const order = fetchOrder(id);
  if (!order) throw fail('Order not found', 404);
  return order;
}

router.get('/orders', (req, res) => {
  const status = String(req.query.status || '').trim().toUpperCase();
  const paymentStatus = String(req.query.paymentStatus || '').trim().toUpperCase();
  const search = String(req.query.search || '').trim().slice(0, 100);

  const clauses = ['o.deleted_at IS NULL'];
  const params = [];

  if (ORDER_STATUSES.includes(status)) {
    clauses.push('o.status = ?');
    params.push(status);
  }
  if (PAYMENT_STATUSES.includes(paymentStatus)) {
    clauses.push('o.payment_status = ?');
    params.push(paymentStatus);
  }
  if (search) {
    clauses.push('(o.customer_order_no LIKE ? OR o.acceptance_no LIKE ? OR c.name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = db
    .prepare(
      `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email,
              (SELECT COUNT(*) FROM plates p WHERE p.order_id = o.id) AS plate_count
       FROM orders o
       LEFT JOIN customer_orgs c ON c.id = o.customer_org_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY o.created_at DESC`
    )
    .all(...params);

  res.json({ orders: rows.map(serializeOrder) });
});

router.get('/customers', (req, res) => {
  const customers = db
    .prepare('SELECT id, name, phone, email FROM customer_orgs ORDER BY name COLLATE NOCASE')
    .all();
  res.json({ customers });
});

router.get('/orders/:id', (req, res) => {
  const order = orderOrThrow(req.params.id);
  res.json({ order: serializeOrder(order), editable: isEditable(order) });
});

// Create an order on behalf of a selected customer.
router.post('/orders', (req, res) => {
  const customerOrgId = String(req.body?.customerOrgId || '').trim();
  if (!customerOrgId) throw fail('Select a customer for this order');
  if (!db.prepare('SELECT id FROM customer_orgs WHERE id = ?').get(customerOrgId)) {
    throw fail('Customer not found', 404);
  }

  const input = parseOrderInput({
    ...req.body,
    enteredByName: String(req.body?.enteredByName || '').trim() || req.user.name
  });
  const id = newId();
  const timestamp = now();

  tx(() => {
    db.prepare(
      `INSERT INTO orders (
        id, customer_order_no, order_date, entered_by_name, created_by,
        customer_org_id, unit, status, payment_status, subtotal, total,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DRAFT', 'UNPAID', ?, ?, ?, ?)`
    ).run(
      id,
      input.customerOrderNo,
      input.orderDate,
      input.enteredByName,
      req.user.id,
      customerOrgId,
      input.unit,
      input.total,
      input.total,
      timestamp,
      timestamp
    );
    writePlates(id, input.plates);
    audit(id, req.user.id, 'ADMIN_ORDER_CREATED', {
      plates: input.plates.length,
      total: input.total,
      customerOrgId
    });
  });

  res.status(201).json({ order: serializeOrder(orderOrThrow(id)) });
});

router.patch('/orders/:id', (req, res) => {
  const order = orderOrThrow(req.params.id);
  const input = parseOrderInput(req.body);

  tx(() => {
    db.prepare(
      `UPDATE orders SET
        customer_order_no = ?, order_date = ?, entered_by_name = ?, unit = ?,
        subtotal = ?, total = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      input.customerOrderNo,
      input.orderDate,
      input.enteredByName,
      input.unit,
      input.total,
      input.total,
      now(),
      order.id
    );
    writePlates(order.id, input.plates);
    audit(order.id, req.user.id, 'ADMIN_ORDER_UPDATED', { plates: input.plates.length });
  });

  res.json({ order: serializeOrder(orderOrThrow(order.id)) });
});

router.patch('/orders/:id/status', (req, res) => {
  const order = orderOrThrow(req.params.id);
  const status = String(req.body?.status || '').trim().toUpperCase();
  if (!ORDER_STATUSES.includes(status)) throw fail('Unknown order status');

  db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(
    status,
    now(),
    order.id
  );
  audit(order.id, req.user.id, 'ADMIN_STATUS_CHANGED', { from: order.status, to: status });

  res.json({ order: serializeOrder(orderOrThrow(order.id)) });
});

// Verify or reject the latest (or a selected) uploaded payment proof.
router.post('/orders/:id/verify-payment', (req, res) => {
  const order = orderOrThrow(req.params.id);
  const reject = Boolean(req.body?.reject);
  const paymentId = String(req.body?.paymentId || '').trim();
  const reason = String(req.body?.reason || '').trim().slice(0, 300);

  const proof = paymentId
    ? db
        .prepare('SELECT * FROM payments WHERE id = ? AND order_id = ?')
        .get(paymentId, order.id)
    : db
        .prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1')
        .get(order.id);

  if (!proof) throw fail('No payment proof found for this order', 404);

  tx(() => {
    db.prepare(
      `UPDATE payments SET
        status = ?, verified_by = ?, verified_at = ?, rejection_reason = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      reject ? 'REJECTED' : 'VERIFIED',
      req.user.id,
      now(),
      reject ? reason || 'Rejected by admin' : null,
      now(),
      proof.id
    );
    db.prepare('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?').run(
      reject ? 'UNPAID' : 'PAID',
      now(),
      order.id
    );
    audit(order.id, req.user.id, reject ? 'PAYMENT_REJECTED' : 'PAYMENT_VERIFIED', {
      paymentId: proof.id,
      reason: reject ? reason : null
    });
  });

  res.json({ order: serializeOrder(orderOrThrow(order.id)) });
});

router.delete('/orders/:id', (req, res) => {
  const order = orderOrThrow(req.params.id);
  db.prepare('UPDATE orders SET deleted_at = ?, updated_at = ? WHERE id = ?').run(
    now(),
    now(),
    order.id
  );
  audit(order.id, req.user.id, 'ADMIN_ORDER_DELETED', null);
  res.json({ ok: true });
});

export default router;
