import React from 'react';
import { Copy, ListChecks } from 'lucide-react';
import DimensionInputs from '../DimensionInputs';
import MachiningOptions from '../MachiningOptions';
import {
  MATERIALS,
  ACCURACY_OPTIONS,
  FINISH_OPTIONS,
  GRINDING_TYPES
} from '../../utils/costingCalculator';

export default function PlateForm({
  plate,
  index,
  resolved,
  costing,
  unit,
  error,
  onChange,
  onCopyModeChange,
  onApplyPreset
}) {
  const isFirst = index === 0;
  const sameAsFirst = !isFirst && plate.copyMode === 'SAME_AS_FIRST';

  const accuracy = ACCURACY_OPTIONS.find((a) => a.id === resolved.accuracy);
  const finish = FINISH_OPTIONS.find((f) => f.id === resolved.finish);
  const grindingType = GRINDING_TYPES.find((g) => g.id === resolved.grindingType);

  return (
    <div className="plate-form">
      <DimensionInputs
        length={plate.length}
        breadth={plate.breadth}
        height={plate.height}
        unit={unit}
        rawDimensions={costing.dimensionsRawInActiveUnit}
        onChangeLength={(v) => onChange('length', v)}
        onChangeBreadth={(v) => onChange('breadth', v)}
        onChangeHeight={(v) => onChange('height', v)}
        onApplyPreset={onApplyPreset}
      />

      {error && <div className="field-error plate-error">{error}</div>}

      {!isFirst && (
        <div className="glass-panel copy-panel">
          <div className="copy-panel-title">
            <Copy size={16} color="var(--accent-cyan)" />
            <span>Plate {index + 1}: same parameters as Plate 1?</span>
          </div>

          <div className="copy-options">
            <label className={`copy-option ${sameAsFirst ? 'active' : ''}`}>
              <input
                type="radio"
                name={`copy-mode-${plate.id}`}
                checked={sameAsFirst}
                onChange={() => onCopyModeChange('SAME_AS_FIRST')}
              />
              <span>All parameters same as first plate</span>
            </label>

            <label className={`copy-option ${!sameAsFirst ? 'active' : ''}`}>
              <input
                type="radio"
                name={`copy-mode-${plate.id}`}
                checked={!sameAsFirst}
                onChange={() => onCopyModeChange('CUSTOM')}
              />
              <span>No, want to change parameters</span>
            </label>
          </div>

          {sameAsFirst && (
            <div className="inherited-summary">
              <span className="inherited-label">
                <ListChecks size={13} /> Inherited from Plate 1:
              </span>
              <span className="chip">{MATERIALS[resolved.material]?.name}</span>
              <span className="chip">{resolved.description}</span>
              <span className="chip">{accuracy?.label}</span>
              <span className="chip">{finish?.label}</span>
              <span className="chip">{resolved.chamfer ? 'Chamfer' : 'No chamfer'}</span>
              <span className="chip">
                {resolved.grindingRequired
                  ? `${grindingType?.label} · ${resolved.grindingAccuracy} mm`
                  : 'No grinding'}
              </span>
              <span className="chip">Qty {resolved.quantity}</span>
            </div>
          )}
        </div>
      )}

      {(isFirst || !sameAsFirst) && (
        <MachiningOptions
          material={resolved.material}
          onChangeMaterial={(v) => onChange('material', v)}
          description={resolved.description}
          onChangeDescription={(v) => onChange('description', v)}
          accuracy={resolved.accuracy}
          onChangeAccuracy={(v) => onChange('accuracy', v)}
          finish={resolved.finish}
          onChangeFinish={(v) => onChange('finish', v)}
          chamfer={resolved.chamfer}
          onToggleChamfer={() => onChange('chamfer', !resolved.chamfer)}
          grindingRequired={resolved.grindingRequired}
          onToggleGrindingRequired={() =>
            onChange('grindingRequired', !resolved.grindingRequired)
          }
          grindingType={resolved.grindingType}
          onChangeGrindingType={(v) => onChange('grindingType', v)}
          grindingAccuracy={resolved.grindingAccuracy}
          onChangeGrindingAccuracy={(v) => onChange('grindingAccuracy', v)}
        />
      )}
    </div>
  );
}
