import React from 'react';
import { X, Download, Send } from 'lucide-react';
import { MATERIALS } from '../../utils/costingCalculator';

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;

export default function OrderReviewModal({
  isOpen,
  onClose,
  header,
  dateLabel,
  unit,
  rows,
  total,
  onDownload,
  onSubmit,
  busy = false,
  error = ''
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={busy ? undefined : onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="review-head">
          <h2>Order review</h2>
          <p>
            {header.customerOrderNo} · {dateLabel} · entered by {header.enteredByName}
          </p>
        </div>

        <div className="review-table-wrap">
          <table className="review-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Size ({unit})</th>
                <th>Material</th>
                <th>Process</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Line total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.plate.id}>
                  <td>{index + 1}</td>
                  <td>
                    {row.plate.length} × {row.plate.breadth} × {row.plate.height}
                  </td>
                  <td>{MATERIALS[row.resolved.material]?.name}</td>
                  <td>
                    {row.resolved.description} · {row.resolved.accuracy} · {row.resolved.finish}
                    {row.resolved.chamfer ? ' · chamfer' : ''}
                    {row.resolved.grindingRequired
                      ? ` · ${row.resolved.grindingType} grinding ${row.resolved.grindingAccuracy}mm`
                      : ''}
                  </td>
                  <td>{row.qty}</td>
                  <td>{money(row.costing.totalCost)}</td>
                  <td className="review-line-total">{money(row.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="review-total">
          <span>Order total</span>
          <strong>{money(total)}</strong>
        </div>

        <p className="review-note">
          Submitting saves the order, locks in these prices and assigns our acceptance number.
        </p>

        {error && <div className="field-error">{error}</div>}

        <div className="review-actions">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Back to order
          </button>
          <button type="button" className="btn-secondary" onClick={onDownload} disabled={busy}>
            <Download size={15} />
            <span>JSON</span>
          </button>
          <button type="button" className="btn-primary" onClick={onSubmit} disabled={busy}>
            <Send size={15} />
            <span>{busy ? 'Submitting…' : 'Submit order'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
