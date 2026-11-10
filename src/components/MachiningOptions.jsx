import React from 'react';
import {
  Wrench,
  CheckCircle2,
  Sparkles,
  Disc,
  Layers,
  SlidersHorizontal,
  Compass
} from 'lucide-react';
import {
  MATERIALS,
  DESCRIPTIONS,
  ACCURACY_OPTIONS,
  FINISH_OPTIONS,
  GRINDING_TYPES,
  GRINDING_ACCURACY
} from '../utils/costingCalculator';

export default function MachiningOptions({
  material,
  onChangeMaterial,
  description,
  onChangeDescription,
  accuracy,
  onChangeAccuracy,
  finish,
  onChangeFinish,
  chamfer,
  onToggleChamfer,
  grindingRequired,
  onToggleGrindingRequired,
  grindingType,
  onChangeGrindingType,
  grindingAccuracy,
  onChangeGrindingAccuracy
}) {
  return (
    <div className="glass-panel">
      <div className="glass-panel-header">
        <div>
          <div className="glass-panel-title">
            <Wrench size={20} color="var(--accent-cyan)" />
            <span>Machining & Process Specifications</span>
          </div>
          <div className="glass-panel-subtitle">
            Configure material, surface finish, chamfering, and grinding tolerances
          </div>
        </div>
      </div>

      {/* 1. Description Name (Punch / Cavity / Back plate) */}
      <div className="form-section">
        <div className="section-label">
          <span>Part Description / Function</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Required</span>
        </div>
        <div className="pill-group">
          {DESCRIPTIONS.map((d) => (
            <button
              key={d.id}
              id={`btn-desc-${d.id.toLowerCase().replace(/\s+/g, '-')}`}
              type="button"
              className={`pill-button ${description === d.id ? 'active' : ''}`}
              onClick={() => onChangeDescription(d.id)}
            >
              {description === d.id && <CheckCircle2 size={14} color="var(--accent-cyan)" />}
              <span>{d.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Raw Material (MS / Steel EN8 / Aluminium) */}
      <div className="form-section">
        <div className="section-label">
          <span>Raw Material Grade</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>
            Density: {MATERIALS[material]?.densityGcm3} g/cm³
          </span>
        </div>
        <div className="material-grid">
          {Object.values(MATERIALS).map((m) => (
            <div
              key={m.id}
              id={`card-material-${m.id.toLowerCase()}`}
              className={`material-card ${material === m.id ? 'active' : ''}`}
              onClick={() => onChangeMaterial(m.id)}
            >
              <div className="material-card-name">{m.name}</div>
              <div className="material-card-density">{m.densityGcm3} g/cm³</div>
              <div className="material-card-rate">₹{m.ratePerKg} / kg base</div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Accuracy / Tolerance (±1 mm / ±0.5 mm / ±0.1 mm) */}
      <div className="form-section">
        <div className="section-label">
          <span>Machining Accuracy / Tolerance</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Overall Dimensional</span>
        </div>
        <div className="pill-group">
          {ACCURACY_OPTIONS.map((acc) => (
            <button
              key={acc.id}
              id={`btn-accuracy-${acc.id}`}
              type="button"
              className={`pill-button ${accuracy === acc.id ? 'active' : ''}`}
              onClick={() => onChangeAccuracy(acc.id)}
            >
              {accuracy === acc.id && <CheckCircle2 size={14} color="var(--accent-cyan)" />}
              <span>{acc.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Finish (Milling / Shaping) */}
      <div className="form-section">
        <div className="section-label">
          <span>Machining Finish Process</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Milling vs Shaping</span>
        </div>
        <div className="pill-group">
          {FINISH_OPTIONS.map((f) => (
            <button
              key={f.id}
              id={`btn-finish-${f.id}`}
              type="button"
              className={`pill-button ${finish === f.id ? 'active' : ''}`}
              onClick={() => onChangeFinish(f.id)}
            >
              {finish === f.id && <CheckCircle2 size={14} color="var(--accent-cyan)" />}
              <span>{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 5. Machine Chamfer (Y / N) */}
      <div className="form-section">
        <div className="section-label">
          <span>Edge Chamfering</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Deburring & Safety</span>
        </div>
        <div
          id="toggle-chamfer"
          className={`toggle-switch-container ${chamfer ? 'active' : ''}`}
          onClick={onToggleChamfer}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              Machine Chamfer [ Y / N ]
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Apply 1×45° precision bevel chamfer to all top edge perimeters
            </div>
          </div>
          <div className={`switch-track ${chamfer ? 'checked' : ''}`}>
            <div className="switch-thumb" />
          </div>
        </div>
      </div>

      {/* 6. Top / Bottom Grinding Section (Y / N, Surface / Rotary, 0.1 / 0.02) */}
      <div className="form-section">
        <div className="section-label">
          <span>Grinding Operations</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--accent-emerald)' }}>High Precision</span>
        </div>
        <div
          id="toggle-grinding"
          className={`toggle-switch-container ${grindingRequired ? 'active' : ''}`}
          onClick={onToggleGrindingRequired}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              Top / Bottom Grinding Required [ Y / N ]
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Precision flat surface grinding for top and bottom reference faces
            </div>
          </div>
          <div className={`switch-track ${grindingRequired ? 'checked' : ''}`}>
            <div className="switch-thumb" />
          </div>
        </div>

        {/* Conditional Subpanel: Shows when Grinding Required is Y */}
        {grindingRequired && (
          <div className="grinding-subpanel">
            {/* Grinding Type (Surface / Rotary) */}
            <div>
              <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Grinding Process Type [ Surface / Rotary ]
              </div>
              <div className="pill-group">
                {GRINDING_TYPES.map((gt) => (
                  <button
                    key={gt.id}
                    id={`btn-grindtype-${gt.id}`}
                    type="button"
                    className={`pill-button ${grindingType === gt.id ? 'active' : ''}`}
                    onClick={() => onChangeGrindingType(gt.id)}
                  >
                    {grindingType === gt.id && <Disc size={14} color="var(--accent-cyan)" />}
                    <span>{gt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Grinding Accuracy (0.1 / 0.02) */}
            <div>
              <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Top / Bottom Grinding Accuracy [ 0.1 / 0.02 ]
              </div>
              <div className="pill-group">
                {GRINDING_ACCURACY.map((ga) => (
                  <button
                    key={ga.id}
                    id={`btn-grindacc-${ga.id.replace('.', '_')}`}
                    type="button"
                    className={`pill-button ${grindingAccuracy === ga.id ? 'active' : ''}`}
                    onClick={() => onChangeGrindingAccuracy(ga.id)}
                  >
                    {grindingAccuracy === ga.id && <CheckCircle2 size={14} color="var(--accent-cyan)" />}
                    <span>{ga.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
