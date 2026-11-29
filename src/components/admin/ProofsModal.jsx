import React, { useEffect, useState } from 'react';
import { Ban, Check, FileText, X } from 'lucide-react';
import { api } from '../../lib/api';

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;
const dateLabel = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function ProofsModal({ isOpen, onClose, order, onChanged }) {
  const [proofs, setProofs] = useState([]);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    if (!isOpen || !order) return undefined;
    let cancelled = false;
    setError('');

    api(`/orders/${order.id}/payment-proofs`)
      .then((data) => {
        if (!cancelled) setProofs(data.proofs);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const decide = async (proof, reject) => {
    setBusyId(proof.id);
    setError('');
    try {
      await api(`/admin/orders/${order.id}/verify-payment`, {
        method: 'POST',
        body: { paymentId: proof.id, reject, reason: reject ? reason : undefined }
      });
      setReason('');
      const data = await api(`/orders/${order.id}/payment-proofs`);
      setProofs(data.proofs);
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content proof-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        <div className="review-head">
          <h2>Payment proofs</h2>
          <p>
            {order.acceptanceNo || order.customerOrderNo} · {money(order.total)} · currently{' '}
            {order.paymentStatus}
          </p>
        </div>

        <label className="order-field-label" htmlFor="proof-rejection-reason">
          Rejection reason (used when rejecting a proof)
        </label>
        <input
          id="proof-rejection-reason"
          className="text-input"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Receipt is not legible"
        />

        {error && <div className="field-error" style={{ marginTop: '0.75rem' }}>{error}</div>}

        {proofs.length === 0 ? (
          <p className="dash-empty" style={{ marginTop: '1rem' }}>No proof uploaded yet.</p>
        ) : (
          <div className="proof-list">
            {proofs.map((proof) => (
              <div className="proof-item" key={proof.id}>
                <div className="proof-details">
                  <FileText size={16} color="var(--accent-cyan)" />
                  <div>
                    <a href={`/api/payments/${proof.id}/file`} target="_blank" rel="noreferrer">
                      {proof.fileName}
                    </a>
                    <div className="proof-meta">
                      {money(proof.amount)} · {proof.method.replace('_', ' ')} · {dateLabel(proof.createdAt)}
                      {proof.reference ? ` · ref ${proof.reference}` : ''}
                    </div>
                    <div className="proof-meta">Status: {proof.status}</div>
                    {proof.rejectionReason && (
                      <div className="proof-meta">Reason: {proof.rejectionReason}</div>
                    )}
                  </div>
                </div>
                <div className="proof-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={busyId === proof.id}
                    onClick={() => decide(proof, true)}
                  >
                    <Ban size={14} />
                    <span>Reject</span>
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busyId === proof.id}
                    onClick={() => decide(proof, false)}
                  >
                    <Check size={14} />
                    <span>Approve payment</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
