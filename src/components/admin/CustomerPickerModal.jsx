import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { api } from '../../lib/api';

export default function CustomerPickerModal({ isOpen, onClose, onSelect }) {
  const [customers, setCustomers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    setError('');

    api('/admin/customers')
      .then((data) => {
        if (!cancelled) setCustomers(data.customers);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        <div className="review-head">
          <h2>Create order for customer</h2>
          <p>Choose whose account the new order will be saved under.</p>
        </div>

        {error && <div className="field-error">{error}</div>}

        <div className="customer-list">
          {customers.map((customer) => (
            <button
              type="button"
              className="customer-item"
              key={customer.id}
              onClick={() => onSelect(customer.id)}
            >
              <div>
                <strong>{customer.name}</strong>
                <div className="proof-meta">{customer.email || 'No email on file'}</div>
              </div>
              <ArrowRight size={16} color="var(--accent-cyan)" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
