import React from 'react';
import { Plus, ClipboardCheck } from 'lucide-react';

export default function OrderActionsBar({ onAddPlate, onSubmit, submitDisabled = false }) {
  return (
    <div className="glass-panel order-actions">
      <button type="button" className="btn-secondary" onClick={onAddPlate} disabled={submitDisabled}>
        <Plus size={16} />
        <span>Add another plate</span>
      </button>

      <button type="button" className="btn-primary" onClick={onSubmit} disabled={submitDisabled}>
        <ClipboardCheck size={17} />
        <span>Order complete, please quote</span>
      </button>
    </div>
  );
}
