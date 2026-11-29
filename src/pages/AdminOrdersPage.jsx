import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  FileText,
  LogOut,
  Plus,
  Search,
  Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import ProofsModal from '../components/admin/ProofsModal';
import CustomerPickerModal from '../components/admin/CustomerPickerModal';

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;
const dateLabel = (iso) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '—';

const ORDER_STATUSES = [
  'DRAFT',
  'QUOTED',
  'ACCEPTED',
  'IN_PRODUCTION',
  'READY',
  'COMPLETED',
  'CANCELLED'
];

const EMPTY_FILTERS = { search: '', status: '', paymentStatus: '' };

export default function AdminOrdersPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');

  const [proofsOrder, setProofsOrder] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setActionError('');

    const params = new URLSearchParams();
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.status) params.set('status', filters.status);
    if (filters.paymentStatus) params.set('paymentStatus', filters.paymentStatus);
    const query = params.toString();

    try {
      const data = await api(`/admin/orders${query ? `?${query}` : ''}`);
      setOrders(data.orders);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (fn) => {
    setActionError('');
    try {
      await fn();
      await load();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const refreshProofOrder = async () => {
    try {
      const data = await api(`/admin/orders/${proofsOrder.id}`);
      setProofsOrder(data.order);
    } catch {
      /* the list reload below shows any error */
    }
    await load();
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-container">
      <header className="dash-header">
        <div className="dash-brand">
          <FileText size={20} color="var(--accent-cyan)" />
          <span>Plate Machining · Admin</span>
        </div>
        <div className="dash-user">
          <span className="dash-user-name">{user?.name}</span>
          <Link className="btn-secondary" to="/">
            <ArrowLeft size={14} />
            <span>Customer dashboard</span>
          </Link>
          <button type="button" className="btn-secondary" onClick={handleSignOut}>
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        <div className="admin-title-row">
          <div>
            <h1 className="dash-title">All orders</h1>
            <p className="dash-subtitle">Newest first · create, edit, verify and track orders</p>
          </div>
          <button type="button" className="btn-primary" onClick={() => setPickerOpen(true)}>
            <Plus size={16} />
            <span>Create order on behalf</span>
          </button>
        </div>

        <div className="admin-toolbar glass-panel">
          <div className="admin-search">
            <Search size={15} color="var(--text-muted)" />
            <input
              className="text-input"
              type="search"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Order no., acceptance no. or customer"
            />
          </div>
          <select
            className="mini-select"
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
          >
            <option value="">All order statuses</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
          <select
            className="mini-select"
            value={filters.paymentStatus}
            onChange={(e) => setFilters((prev) => ({ ...prev, paymentStatus: e.target.value }))}
          >
            <option value="">All payment statuses</option>
            <option value="UNPAID">UNPAID</option>
            <option value="PROOF_SUBMITTED">PROOF SUBMITTED</option>
            <option value="PAID">PAID</option>
          </select>
          <button type="button" className="btn-secondary" onClick={() => setFilters(EMPTY_FILTERS)}>
            Clear
          </button>
        </div>

        {actionError && <div className="notice" style={{ marginBottom: '1rem' }}>{actionError}</div>}

        <section className="glass-panel admin-table-wrap">
          {loading ? (
            <p className="dash-empty" style={{ padding: '1.5rem' }}>Loading orders…</p>
          ) : orders.length === 0 ? (
            <p className="dash-empty" style={{ padding: '1.5rem' }}>No orders match these filters.</p>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table admin-table">
                <thead>
                  <tr>
                    <th>Acceptance no.</th>
                    <th>Order no.</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Plates</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Order status</th>
                    <th>Entered by</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="mono">{order.acceptanceNo || '—'}</td>
                      <td>{order.customerOrderNo}</td>
                      <td>{order.customerName || '—'}</td>
                      <td>{dateLabel(order.orderDate)}</td>
                      <td>{order.plateCount ?? order.plates?.length ?? 0}</td>
                      <td className="mono">{money(order.total)}</td>
                      <td>
                        <span
                          className={`status-pill status-pay-${order.paymentStatus
                            .toLowerCase()
                            .replace('_', '-')}`}
                        >
                          {order.paymentStatus.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <select
                          className="mini-select"
                          value={order.status}
                          onChange={(e) => runAction(() =>
                            api(`/admin/orders/${order.id}/status`, {
                              method: 'PATCH',
                              body: { status: e.target.value }
                            })
                          )}
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status.replace('_', ' ')}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{order.enteredByName}</td>
                      <td>
                        <div className="admin-row-actions">
                          <Link className="icon-btn" title="View / edit order" to={`/order/${order.id}`}>
                            <FileText size={15} />
                          </Link>
                          <button
                            type="button"
                            className="icon-btn"
                            title="View payment proofs"
                            onClick={() => setProofsOrder(order)}
                          >
                            <Search size={15} />
                          </button>
                          {order.paymentStatus === 'PROOF_SUBMITTED' && (
                            <button
                              type="button"
                              className="icon-btn icon-btn-success"
                              title="Approve payment proof"
                              onClick={() => runAction(() =>
                                api(`/admin/orders/${order.id}/verify-payment`, {
                                  method: 'POST',
                                  body: {}
                                })
                              )}
                            >
                              <Check size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            title="Delete order"
                            onClick={() => {
                              if (window.confirm(`Delete order ${order.customerOrderNo}?`)) {
                                runAction(() =>
                                  api(`/admin/orders/${order.id}`, { method: 'DELETE' })
                                );
                              }
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <ProofsModal
        isOpen={Boolean(proofsOrder)}
        onClose={() => setProofsOrder(null)}
        order={proofsOrder}
        onChanged={refreshProofOrder}
      />
      <CustomerPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(customerId) => navigate(`/order/new?customer=${customerId}`)}
      />
    </div>
  );
}
