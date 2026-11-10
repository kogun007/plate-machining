import React from 'react';
import { CalendarDays, Hash, UserRound } from 'lucide-react';

export default function OrderHeader({
  dateLabel,
  orderNo,
  enteredBy,
  onChangeOrderNo,
  onChangeEnteredBy,
  errors = {}
}) {
  return (
    <div className="glass-panel order-header">
      <div className="order-header-row">
        <div className="order-date">
          <CalendarDays size={18} color="var(--accent-cyan)" />
          <div>
            <div className="order-field-label">Order date</div>
            <strong className="order-date-value">{dateLabel}</strong>
          </div>
        </div>

        <div className="order-field">
          <label className="order-field-label" htmlFor="input-order-no">
            <Hash size={12} /> Customer order number *
          </label>
          <input
            id="input-order-no"
            className="text-input"
            type="text"
            value={orderNo}
            onChange={(e) => onChangeOrderNo(e.target.value)}
            placeholder="e.g. PO-2026-018"
            autoComplete="off"
          />
          {errors.customerOrderNo && <span className="field-error">{errors.customerOrderNo}</span>}
        </div>

        <div className="order-field">
          <label className="order-field-label" htmlFor="input-entered-by">
            <UserRound size={12} /> Order entered by *
          </label>
          <input
            id="input-entered-by"
            className="text-input"
            type="text"
            value={enteredBy}
            onChange={(e) => onChangeEnteredBy(e.target.value)}
            placeholder="Your name"
            autoComplete="name"
          />
          {errors.enteredByName && <span className="field-error">{errors.enteredByName}</span>}
        </div>
      </div>
    </div>
  );
}
