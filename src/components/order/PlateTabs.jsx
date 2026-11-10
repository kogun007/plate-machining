import React from 'react';
import { Layers, Trash2 } from 'lucide-react';

export default function PlateTabs({ plates, activeId, onSelect, onRemove }) {
  return (
    <div className="plate-tabs">
      {plates.map((plate, index) => (
        <button
          key={plate.id}
          type="button"
          className={`plate-tab ${plate.id === activeId ? 'active' : ''}`}
          onClick={() => onSelect(plate.id)}
        >
          <Layers size={13} />
          <span>Plate {index + 1}</span>
        </button>
      ))}

      <span className="plate-tabs-spacer" />

      {plates.length > 1 && (
        <button
          type="button"
          className="plate-remove-btn"
          onClick={() => onRemove(activeId)}
          title="Remove the selected plate"
        >
          <Trash2 size={13} />
          <span>Remove plate</span>
        </button>
      )}
    </div>
  );
}
