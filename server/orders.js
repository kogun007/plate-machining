import { Router } from 'express';
import { db, newId, now, audit, tx } from './db.js';
import { requireAuth, requireRole } from './auth.js';
import { calculateMachiningCost, UNITS } from '../src/utils/costingCalculator.js';

const router = Router();

const EDITABLE_STATUSES = ['DRAFT', 'QUOTED', 'ACCEPTED'];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const bad = (message) => new HttpError(400, message);

const serializePlate = (plate) => ({
  id: plate.id,
  seq: plate.seq,
  copyMode: plate.copy_mode,
  length: plate.length,
  breadth: plate.breadth,
  height: plate.height,
  unit: plate.unit,
  material: plate.material,
  description: plate.description,
  accuracy: plate.accuracy,
  finish: plate.finish,
  chamfer: Boolean(plate.chamfer),
  grindingRequired: Boolean(plate.grinding_required),
  grindingType: plate.grinding_type,
  grindingAccuracy: plate.grinding_accuracy,
  quantity: plate.quantity,
  unitPrice: plate.unit_price,
  lineTotal: plate.line_total
});

const serializeOrder = (order) => ({
  id: order.id,
  customerOrderNo: order.customer_order_no,
  acceptanceNo: order.acceptance_no,
  orderDate: order.order_date,
  enteredByName: order.entered_by_name,
  unit: order.unit,
  status: order.status,
  paymentStatus: order.payment_status,
  subtotal: order.subtotal,
  total: order.total,
  submittedAt: order.submitted_at,
  createdAt: order.created_at,
  updatedAt: order.updated_at,
  plateCount: order.plate_count,
  customerName: order.customer_name || null,
  customerPhone: order.customer_phone || null,
  customerEmail: order.customer_email || null,
  plates: order.plates ? order.plates.map(serializePlate) : undefined
});

function fetchOrder(id) {
  const order = db
    .prepare(
      `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
       FROM orders o
       LEFT JOIN customer_orgs c ON c.id = o.customer_org_id
       WHERE o.id = ? AND o.deleted_at IS NULL`
    )
    .get(id);
  if (!order) return null;
  order.plates = db
    .prepare('SELECT * FROM plates WHERE order_id = ? ORDER BY seq')
    .all(id);
  return order;
}

function getOrderOrThrow(user, id) {
  const order = fetchOrder(id);
  if (!order) throw new HttpError(404, 'Order not found');
  if (user.role !== 'admin' && order.customer_org_id !== user.customer_org_id) {
    throw new HttpError(403, 'You do not have access to this order');
  }
  return order;
}

const isEditable = (order) =>
  ['UNPAID', 'PROOF_SUBMITTED'].includes(order.payment_status) &&
  EDITABLE_STATUSES.includes(order.status);

function nextAcceptanceNo() {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const scope = `PM-${yy}${mm}`;

  return tx(() => {
    const row = db.prepare('SELECT value FROM sequences WHERE scope = ?').get(scope);
    const next = (row?.value || 0) + 1;
    if (row) {
      db.prepare('UPDATE sequences SET value = ? WHERE scope = ?').run(next, scope);
    } else {
      db.prepare('INSERT INTO sequences (scope, value) VALUES (?, ?)').run(scope, next);
    }
    return `${scope}-${String(next).padStart(4, '0')}`;
  });
}

function parseOrderInput(body) {
  const customerOrderNo = String(body?.customerOrderNo || '').trim();
  const enteredByName = String(body?.enteredByName || '').trim();
  const unit = UNITS[body?.unit] ? body.unit : 'mm';
  const orderDate = String(body?.orderDate || new Date().toISOString().slice(0, 10));
  const rawPlates = body?.plates;

  if (!customerOrderNo) throw bad('Customer order number is required');
  if (!enteredByName) throw bad('Entered-by name is required');
  if (!Array.isArray(rawPlates) || rawPlates.length === 0) {
    throw bad('Add at least one plate');
  }
  if (rawPlates.length > 50) throw bad('A single order can hold at most 50 plates');

  const first = rawPlates[0];

  const plates = rawPlates.map((plate, index) => {
    const length = Number(plate?.length);
    const breadth = Number(plate?.breadth);
    const height = Number(plate?.height);

    if (!(length > 0 && breadth > 0 && height > 0)) {
      throw bad(`Plate ${index + 1}: length, breadth and height must be greater than zero`);
    }

    const sameAsFirst = index > 0 && plate?.copyMode === 'SAME_AS_FIRST';
    const source = sameAsFirst ? first : plate;

    return {
      copyMode: index === 0 ? 'CUSTOM' : sameAsFirst ? 'SAME_AS_FIRST' : 'CUSTOM',
      length,
      breadth,
      height,
      unit,
      material: String(source?.material || 'MS'),
      description: String(source?.description || 'Punch'),
      accuracy: String(source?.accuracy || '1mm'),
      finish: String(source?.finish || 'milling'),
      chamfer: Boolean(source?.chamfer),
      grindingRequired: Boolean(source?.grindingRequired),
      grindingType: String(source?.grindingType || 'surface'),
      grindingAccuracy: String(source?.grindingAccuracy || '0.1'),
      quantity: Math.min(Math.max(parseInt(source?.quantity, 10) || 1, 1), 999)
    };
  });

  const priced = plates.map((plate) => {
    const costing = calculateMachiningCost({ ...plate, unit });
    const unitPrice = costing.totalCost || 0;
    return { ...plate, unitPrice, lineTotal: unitPrice * plate.quantity };
  });

  const total = priced.reduce((sum, plate) => sum + plate.lineTotal, 0);
  return { customerOrderNo, enteredByName, orderDate, unit, plates: priced, total };
}

function writePlates(orderId, plates) {
  db.prepare('DELETE FROM plates WHERE order_id = ?').run(orderId);
  const stmt = db.prepare(`
    INSERT INTO plates (
      id, order_id, seq, copy_mode, length, breadth, height, unit, material,
      description, accuracy, finish, chamfer, grinding_required, grinding_type,
      grinding_accuracy, quantity, unit_price, line_total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  plates.forEach((plate, index) => {
    stmt.run(
      newId(),
      orderId,
      index + 1,
      plate.copyMode,
      plate.length,
      plate.breadth,
      plate.height,
      plate.unit,
      plate.material,
      plate.description,
      plate.accuracy,
      plate.finish,
      plate.chamfer ? 1 : 0,
      plate.grindingRequired ? 1 : 0,
      plate.grindingType,
      plate.grindingAccuracy,
      plate.quantity,
      plate.unitPrice,
      plate.lineTotal
    );
  });
}

router.use(requireAuth);

router.get('/', (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const rows = isAdmin
    ? db
        .prepare(
          `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email,
                  (SELECT COUNT(*) FROM plates p WHERE p.order_id = o.id) AS plate_count
           FROM orders o
           LEFT JOIN customer_orgs c ON c.id = o.customer_org_id
           WHERE o.deleted_at IS NULL ORDER BY o.created_at DESC`
        )
        .all()
    : db
        .prepare(
          `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email,
                  (SELECT COUNT(*) FROM plates p WHERE p.order_id = o.id) AS plate_count
           FROM orders o
           LEFT JOIN customer_orgs c ON c.id = o.customer_org_id
           WHERE o.deleted_at IS NULL AND o.customer_org_id = ?
           ORDER BY o.created_at DESC`
        )
        .all(req.user.customer_org_id);

  res.json({ orders: rows.map(serializeOrder) });
});

router.get('/last', (req, res) => {
  const order = db
    .prepare(
      `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
       FROM orders o
       LEFT JOIN customer_orgs c ON c.id = o.customer_org_id
       WHERE o.deleted_at IS NULL AND o.customer_org_id = ?
       ORDER BY o.created_at DESC LIMIT 1`
    )
    .get(req.user.customer_org_id);

  if (!order) return res.json({ order: null, editable: false });
  const full = fetchOrder(order.id);
  return res.json({ order: serializeOrder(full), editable: isEditable(order) });
});

router.get('/:id', (req, res) => {
  const order = getOrderOrThrow(req.user, req.params.id);
  res.json({ order: serializeOrder(order), editable: isEditable(order) });
});

router.post('/', (req, res) => {
  const input = parseOrderInput(req.body);

  let orgId = req.user.customer_org_id;
  if (req.user.role === 'admin') {
    orgId = req.body?.customerOrgId || null;
    if (!orgId) throw bad('Select a customer for this order');
  }
  if (!orgId) throw bad('Your account is not linked to a customer');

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
      orgId,
      input.unit,
      input.total,
      input.total,
      timestamp,
      timestamp
    );
    writePlates(id, input.plates);
    audit(id, req.user.id, 'ORDER_CREATED', {
      plates: input.plates.length,
      total: input.total
    });
  });

  res.status(201).json({ order: serializeOrder(fetchOrder(id)) });
});

router.patch('/:id', (req, res) => {
  const order = getOrderOrThrow(req.user, req.params.id);
  if (!isEditable(order)) {
    throw new HttpError(409, 'This order can no longer be edited');
  }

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
    audit(order.id, req.user.id, 'ORDER_UPDATED', { plates: input.plates.length });
  });

  res.json({ order: serializeOrder(fetchOrder(order.id)) });
});

router.post('/:id/submit', (req, res) => {
  const order = getOrderOrThrow(req.user, req.params.id);
  if (!isEditable(order)) {
    throw new HttpError(409, 'This order can no longer be submitted');
  }

  const acceptanceNo = order.acceptance_no || nextAcceptanceNo();

  tx(() => {
    db.prepare(
      `UPDATE orders SET acceptance_no = ?, status = 'QUOTED', submitted_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(acceptanceNo, now(), now(), order.id);
    audit(order.id, req.user.id, 'ORDER_SUBMITTED', { acceptanceNo });
  });

  res.json({ order: serializeOrder(fetchOrder(order.id)) });
});

router.delete('/:id', requireRole('admin'), (req, res) => {
  const order = getOrderOrThrow(req.user, req.params.id);
  db.prepare('UPDATE orders SET deleted_at = ?, updated_at = ? WHERE id = ?').run(
    now(),
    now(),
    order.id
  );
  audit(order.id, req.user.id, 'ORDER_DELETED', null);
  res.json({ ok: true });
});

export {
  fetchOrder,
  isEditable,
  nextAcceptanceNo,
  parseOrderInput,
  serializeOrder,
  writePlates
};

export default router;
