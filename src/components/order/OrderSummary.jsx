import React from 'react';
import { ListChecks } from 'lucide-react';

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;

export default function OrderSummary({ rows, total, activeId, onSelect }) {
  return (
    <div className="glass-panel order-summary">
      <div className="glass-panel-header">
        <div>
          <div className="glass-panel-title">
            <ListChecks size={18} color="var(--accent-cyan)" />
            <span>Order Summary</span>
          </div>
          <div className="glass-panel-subtitle">
            {rows.length} {rows.length === 1 ? 'plate' : 'plates'} in this order
          </div>
        </div>
      </div>

      <div className="order-summary-list">
        {rows.map((row, index) => (
          <button
            key={row.plate.id}
            type="button"
            className={`order-summary-row ${row.plate.id === activeId ? 'active' : ''}`}
            onClick={() => onSelect(row.plate.id)}
          >
            <span className="order-summary-name">Plate {index + 1}</span>
            <span className="order-summary-dims">
              {row.plate.length} × {row.plate.breadth} × {row.plate.height}
              {row.qty > 1 ? ` · ${row.qty} pcs` : ''}
            </span>
            <span className="order-summary-price">{money(row.lineTotal)}</span>
          </button>
        ))}
      </div>

      <div className="order-total-row">
        <span>Order total</span>
        <span>{money(total)}</span>
      </div>
    </div>
  );
}
