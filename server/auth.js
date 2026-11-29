import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, newId, now, audit, tx } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const secretFile = path.join(__dirname, 'data', 'jwt.secret');

function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  try {
    return fs.readFileSync(secretFile, 'utf8').trim();
  } catch {
    const secret = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(secretFile, secret, { mode: 0o600 });
    return secret;
  }
}

const SECRET = loadSecret();
const COOKIE = 'pm_token';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const publicUser = (user) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  phone: user.phone || null,
  role: user.role,
  customerOrgId: user.customer_org_id
});

export function requireAuth(req, res, next) {
  const token =
    req.cookies?.[COOKIE] ||
    (req.headers.authorization || '').replace(/^Bearer\s+/i, '');

  if (!token) return res.status(401).json({ error: 'Not signed in' });

  try {
    const payload = jwt.verify(token, SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!user) return res.status(401).json({ error: 'Account no longer exists' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired — please sign in again' });
  }
}

export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role)
      ? next()
      : res.status(403).json({ error: 'You do not have access to this action' });

const setCookie = (res, token) =>
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE
  });

const router = Router();

router.post('/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: '7d' });
  setCookie(res, token);
  return res.json({ user: publicUser(user) });
});

router.post('/register', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim();
  const password = String(req.body?.password || '');
  const orgName = String(req.body?.orgName || name).trim();
  const phone = String(req.body?.phone || '').trim().slice(0, 40);

  if (!email || !name || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const orgId = newId();
  const userId = newId();
  const createdAt = now();

  tx(() => {
    db.prepare(
      'INSERT INTO customer_orgs (id, name, phone, email, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(orgId, orgName || name, phone || null, email, createdAt);
    db.prepare(
      'INSERT INTO users (id, email, name, phone, password_hash, role, customer_org_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      userId,
      email,
      name,
      phone || null,
      bcrypt.hashSync(password, 10),
      'customer',
      orgId,
      createdAt
    );
    audit(null, userId, 'USER_REGISTERED', { email });
  });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const token = jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: '7d' });
  setCookie(res, token);
  return res.status(201).json({ user: publicUser(user) });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// WhatsApp contact used for pre-filled, self-service quote sharing.
router.patch('/me', requireAuth, (req, res) => {
  const phone = String(req.body?.phone ?? '').trim().slice(0, 40);

  tx(() => {
    db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(phone || null, req.user.id);
    if (req.user.customer_org_id) {
      db.prepare('UPDATE customer_orgs SET phone = ? WHERE id = ?').run(
        phone || null,
        req.user.customer_org_id
      );
    }
  });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(user) });
});

export default router;
