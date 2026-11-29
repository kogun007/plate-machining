import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Layers,
  LogOut,
  MessageCircle,
  PencilLine,
  Plus,
  ShieldCheck,
  Upload
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PaymentProofModal from '../components/order/PaymentProofModal';

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;

const dateLabel = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function DashboardPage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState({ loading: true, last: null, editable: false, orders: [] });
  const [error, setError] = useState('');
  const [proofOpen, setProofOpen] = useState(false);
  const [phone, setPhone] = useState(user?.phone || '');
  const [contactBusy, setContactBusy] = useState(false);
  const [contactMessage, setContactMessage] = useState('');

  useEffect(() => {
    setPhone(user?.phone || '');
  }, [user?.phone]);

  const load = () => {
    setData((prev) => ({ ...prev, loading: true }));
    Promise.all([api('/orders/last'), api('/orders')])
      .then(([last, list]) => {
        setData({
          loading: false,
          last: last.order,
          editable: last.editable,
          orders: list.orders
        });
      })
      .catch((err) => {
        setError(err.message);
        setData((prev) => ({ ...prev, loading: false }));
      });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const savePhone = async () => {
    setContactBusy(true);
    setContactMessage('');
    try {
      const data = await api('/auth/me', { method: 'PATCH', body: { phone } });
      updateUser(data.user);
      setContactMessage('Saved — WhatsApp quote sharing is ready.');
    } catch (err) {
      setContactMessage(err.message);
    } finally {
      setContactBusy(false);
    }
  };

  return (
    <div className="app-container">
      <header className="dash-header">
        <div className="dash-brand">
          <Layers size={20} color="var(--accent-cyan)" />
          <span>Plate Machining</span>
        </div>
        <div className="dash-user">
          <span className="dash-user-name">{user?.name}</span>
          <button type="button" className="btn-secondary" onClick={handleLogout}>
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        <h1 className="dash-title">Hello, {user?.name?.split(' ')[0] || 'there'}</h1>
        <p className="dash-subtitle">What would you like to do?</p>

        <div className="dash-actions">
          <button
            type="button"
            className="dash-card"
            disabled={!data.last || !data.editable}
            onClick={() => data.last && navigate(`/order/${data.last.id}`)}
          >
            <PencilLine size={22} color="var(--accent-cyan)" />
            <strong>Edit last order</strong>
            <span>
              {data.last
                ? data.editable
                  ? `Order ${data.last.customerOrderNo}`
                  : 'Locked — payment received or order processed'
                : 'No orders yet'}
            </span>
          </button>

          <button type="button" className="dash-card primary" onClick={() => navigate('/order/new')}>
            <Plus size={22} />
            <strong>Enter new order</strong>
            <span>Start a fresh multi-plate order</span>
          </button>

          <button type="button" className="dash-card" disabled={!data.last} onClick={() => data.last && setProofOpen(true)}>
            <Upload size={22} color="var(--accent-emerald)" />
            <strong>Payment sent, attached proof</strong>
            <span>{data.last ? `Attach receipt for ${data.last.acceptanceNo || data.last.customerOrderNo}` : 'No orders yet'}</span>
          </button>

          {user?.role === 'admin' && (
            <button type="button" className="dash-card" onClick={() => navigate('/admin/orders')}>
              <ShieldCheck size={22} color="var(--accent-purple)" />
              <strong>Admin · all orders</strong>
              <span>Approve payments, set status and manage orders</span>
            </button>
          )}
        </div>

        <section className="glass-panel contact-panel">
          <div>
            <MessageCircle size={18} color="var(--accent-emerald)" />
            <strong>WhatsApp number for quotations</strong>
            <p>Used to pre-fill the quote after you submit an order. Your login email is used for email quotes.</p>
          </div>
          <div className="contact-panel-actions">
            <input
              className="text-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 919876543210"
              aria-label="WhatsApp number"
            />
            <button type="button" className="btn-secondary" onClick={savePhone} disabled={contactBusy}>
              {contactBusy ? 'Saving…' : 'Save number'}
            </button>
          </div>
          {contactMessage && <div className="contact-message">{contactMessage}</div>}
        </section>

        {error && (
          <div className="notice" style={{ marginTop: '1.25rem' }}>{error}</div>
        )}

        <section className="dash-orders">
          <div className="dash-orders-head">
            <h2>Recent orders</h2>
            <span>{data.orders.length} total</span>
          </div>

          {data.loading ? (
            <p className="dash-empty">Loading…</p>
          ) : data.orders.length === 0 ? (
            <p className="dash-empty">No orders yet. Start with “Enter new order”.</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Acceptance no.</th>
                    <th>Order no.</th>
                    <th>Date</th>
                    <th>Plates</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((order) => (
                    <tr key={order.id} onClick={() => navigate(`/order/${order.id}`)}>
                      <td className="mono">{order.acceptanceNo || '—'}</td>
                      <td>{order.customerOrderNo}</td>
                      <td>{dateLabel(order.orderDate)}</td>
                      <td>{order.plateCount}</td>
                      <td className="mono">{money(order.total)}</td>
                      <td>
                        <span className={`status-pill status-pay-${(order.paymentStatus || 'UNPAID').toLowerCase().replace('_', '-')}`}>
                          {order.paymentStatus || 'UNPAID'}
                        </span>
                      </td>
                      <td>
                        <span className={`status-pill status-${order.status.toLowerCase()}`}>
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="dash-foot">
          <FileText size={13} /> Orders are saved to the local database.
        </p>
      </main>

      <PaymentProofModal
        isOpen={proofOpen}
        onClose={() => setProofOpen(false)}
        order={data.last}
        onUploaded={() => load()}
      />
    </div>
  );
}
