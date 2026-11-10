import React, { useState } from 'react';
import { X, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../lib/api';

const METHODS = [
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'other', label: 'Other' }
];

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;

export default function PaymentProofModal({ isOpen, onClose, order, onUploaded }) {
  const [file, setFile] = useState(null);
  const [amount, setAmount] = useState(order?.total || 0);
  const [method, setMethod] = useState('bank_transfer');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  if (!isOpen || !order) return null;

  const handleFile = (event) => {
    const next = event.target.files?.[0] || null;
    setFile(next);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) {
      setError('Attach a receipt file (JPG, PNG, WEBP, GIF or PDF)');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const form = new FormData();
      form.append('file', file);
      form.append('amount', String(amount || 0));
      form.append('method', method);
      if (reference.trim()) form.append('reference', reference.trim());

      const res = await fetch(`/api/orders/${order.id}/payment-proof`, {
        method: 'POST',
        credentials: 'include',
        body: form
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);

      setSuccess(data.proof);
      setFile(null);
      setReference('');
      onUploaded?.(data.proof);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={busy ? undefined : onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close-btn" onClick={onClose} disabled={busy} aria-label="Close">
          <X size={20} />
        </button>

        <div className="review-head">
          <h2>Payment sent — attach proof</h2>
          <p>
            Order {order.customerOrderNo} · acceptance {order.acceptanceNo || '—'} · total {money(order.total)}
          </p>
        </div>

        {success ? (
          <div className="payment-success">
            <CheckCircle2 size={32} color="var(--accent-emerald)" />
            <p>
              Proof uploaded. Status: <strong>{success.status}</strong>. Our team will verify it shortly.
            </p>
            <button type="button" className="btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="payment-form">
            <label className="order-field-label" htmlFor="payment-file">
              Receipt / screenshot (JPG, PNG, WEBP, GIF or PDF, max 5 MB)
            </label>
            <label className="payment-dropzone" htmlFor="payment-file">
              <Upload size={20} color="var(--accent-cyan)" />
              <span>{file ? file.name : 'Choose a file…'}</span>
              {file && <small>{(file.size / 1024).toFixed(0)} KB</small>}
            </label>
            <input
              id="payment-file"
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFile}
              disabled={busy}
              className="payment-file-input"
            />
            {file && (
              <p className="payment-file-name">
                {file.name} · {(file.size / 1024).toFixed(0)} KB
              </p>
            )}

            <div className="payment-row">
              <div className="order-field">
                <label className="order-field-label" htmlFor="payment-amount">Amount paid (₹)</label>
                <input
                  id="payment-amount"
                  className="text-input"
                  type="number"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={busy}
                />
              </div>

              <div className="order-field">
                <label className="order-field-label" htmlFor="payment-method">Method</label>
                <select
                  id="payment-method"
                  className="text-input"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  disabled={busy}
                >
                  {METHODS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <label className="order-field-label" htmlFor="payment-reference">
              Transaction / UTR reference (optional)
            </label>
            <input
              id="payment-reference"
              className="text-input"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. UPI txn id"
              disabled={busy}
            />

            {error && (
              <div className="field-error" style={{ marginTop: '0.5rem' }}>
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <div className="review-actions" style={{ marginTop: '1rem' }}>
              <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={busy || !file}>
                <Upload size={15} />
                <span>{busy ? 'Uploading…' : 'Submit proof'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
