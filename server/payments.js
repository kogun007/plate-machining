import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, newId, now, audit, tx } from './db.js';
import { requireAuth, requireRole } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const proofsRoot = path.join(__dirname, 'data', 'proofs');

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf'
]);
const MAX_BYTES = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dir = path.join(proofsRoot, req.params.id);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase().slice(0, 8);
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP, GIF or PDF files are allowed'));
    }
    cb(null, true);
  }
});

const router = Router({ mergeParams: true });

function getOrderOrThrow(user, id) {
  const order = db
    .prepare('SELECT * FROM orders WHERE id = ? AND deleted_at IS NULL')
    .get(id);
  if (!order) {
    const err = new Error('Order not found');
    err.status = 404;
    throw err;
  }
  if (user.role !== 'admin' && order.customer_org_id !== user.customer_org_id) {
    const err = new Error('You do not have access to this order');
    err.status = 403;
    throw err;
  }
  return order;
}

const serializePayment = (row) => ({
  id: row.id,
  orderId: row.order_id,
  amount: row.amount,
  method: row.method,
  reference: row.reference,
  fileName: row.file_name,
  fileMime: row.file_mime,
  fileSize: row.file_size,
  status: row.status,
  rejectionReason: row.rejection_reason,
  createdAt: row.created_at,
  verifiedAt: row.verified_at
});

// List proofs for an order (owner or admin)
router.get('/orders/:id/payment-proofs', requireAuth, (req, res) => {
  const order = getOrderOrThrow(req.user, req.params.id);
  const rows = db
    .prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC')
    .all(order.id);
  res.json({ proofs: rows.map(serializePayment) });
});

// Upload a proof (customer owner only)
router.post('/orders/:id/payment-proof', requireAuth, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      err.status = 400;
      return next(err);
    }
    next();
  });
}, (req, res) => {
  const order = getOrderOrThrow(req.user, req.params.id);

  if (req.user.role !== 'admin' && order.customer_org_id !== req.user.customer_org_id) {
    cleanup(req.file);
    return res.status(403).json({ error: 'You do not have access to this order' });
  }
  if (order.payment_status === 'PAID') {
    cleanup(req.file);
    return res.status(409).json({ error: 'This order is already marked as paid' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Attach a receipt file (JPG, PNG or PDF)' });
  }

  const amount = Math.max(0, parseInt(req.body?.amount, 10) || order.total);
  const method = String(req.body?.method || 'bank_transfer').trim().slice(0, 40);
  const reference = String(req.body?.reference || '').trim().slice(0, 120) || null;

  const id = newId();
  const timestamp = now();

  tx(() => {
    db.prepare(
      `INSERT INTO payments (
         id, order_id, uploaded_by, amount, method, reference, file_path, file_name,
         file_mime, file_size, status, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?)`
    ).run(
      id,
      order.id,
      req.user.id,
      amount,
      method,
      reference,
      req.file.path,
      req.file.originalname || req.file.filename,
      req.file.mimetype,
      req.file.size,
      timestamp,
      timestamp
    );
    db.prepare(
      "UPDATE orders SET payment_status = 'PROOF_SUBMITTED', updated_at = ? WHERE id = ?"
    ).run(timestamp, order.id);
    audit(order.id, req.user.id, 'PAYMENT_PROOF_UPLOADED', {
      paymentId: id,
      amount,
      method,
      reference
    });
  });

  const row = db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
  return res.status(201).json({ proof: serializePayment(row) });
});

// Download a proof file (owner or admin)
router.get('/payments/:paymentId/file', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.paymentId);
  if (!row) return res.status(404).json({ error: 'Proof not found' });

  const order = db
    .prepare('SELECT * FROM orders WHERE id = ? AND deleted_at IS NULL')
    .get(row.order_id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  if (req.user.role !== 'admin' && order.customer_org_id !== req.user.customer_org_id) {
    return res.status(403).json({ error: 'You do not have access to this file' });
  }

  if (!fs.existsSync(row.file_path)) {
    return res.status(404).json({ error: 'File no longer available' });
  }

  res.type(row.file_mime || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${row.file_name.replace(/"/g, '')}"`);
  return res.sendFile(path.resolve(row.file_path));
});

function cleanup(file) {
  if (file?.path) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      /* ignore */
    }
  }
}

export default router;
export { serializePayment };
