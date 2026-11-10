import React from 'react';
import { Box } from 'lucide-react';
import { DEFAULT_RAW_ALLOWANCE_MM, UNITS } from '../utils/costingCalculator';

const PRESETS = [
  { label: '150×100×20', l: 150, b: 100, h: 20 },
  { label: '200×150×25', l: 200, b: 150, h: 25 },
  { label: '300×200×32', l: 300, b: 200, h: 32 },
  { label: '400×250×45', l: 400, b: 250, h: 45 }
];

export default function DimensionInputs({
  length,
  breadth,
  height,
  unit,
  rawDimensions,
  onChangeLength,
  onChangeBreadth,
  onChangeHeight,
  onApplyPreset
}) {
  const unitFactor = UNITS[unit]?.factorToMm || 1;
  const allowL = parseFloat((DEFAULT_RAW_ALLOWANCE_MM.length / unitFactor).toFixed(2));
  const allowB = parseFloat((DEFAULT_RAW_ALLOWANCE_MM.breadth / unitFactor).toFixed(2));
  const allowH = parseFloat((DEFAULT_RAW_ALLOWANCE_MM.height / unitFactor).toFixed(2));

  return (
    <div className="glass-panel">
      <div className="glass-panel-header">
        <div>
          <div className="glass-panel-title">
            <Box size={18} color="var(--accent-cyan)" />
            <span>Finished Size (L × B × H)</span>
          </div>
          <div className="glass-panel-subtitle">
            Raw stock allowance is added automatically (+5 mm L, +5 mm B, +2 mm H)
          </div>
        </div>
      </div>

      <div className="dimension-grid">
        <div className="input-group">
          <label className="input-label" htmlFor="input-length">
            <span>Length (L)</span>
          </label>
          <div className="input-field-wrapper">
            <input
              id="input-length"
              type="number"
              min="1"
              step="any"
              className="dimension-input"
              value={length}
              onChange={(e) => onChangeLength(e.target.value)}
              placeholder="e.g. 200"
            />
            <span className="unit-tag">{unit}</span>
          </div>
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="input-breadth">
            <span>Breadth (B)</span>
          </label>
          <div className="input-field-wrapper">
            <input
              id="input-breadth"
              type="number"
              min="1"
              step="any"
              className="dimension-input"
              value={breadth}
              onChange={(e) => onChangeBreadth(e.target.value)}
              placeholder="e.g. 150"
            />
            <span className="unit-tag">{unit}</span>
          </div>
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="input-height">
            <span>Height (H)</span>
          </label>
          <div className="input-field-wrapper">
            <input
              id="input-height"
              type="number"
              min="1"
              step="any"
              className="dimension-input"
              value={height}
              onChange={(e) => onChangeHeight(e.target.value)}
              placeholder="e.g. 25"
            />
            <span className="unit-tag">{unit}</span>
          </div>
        </div>
      </div>

      <div className="raw-line">
        <span>Raw blank</span>
        <strong>
          {rawDimensions?.l} × {rawDimensions?.b} × {rawDimensions?.h} {unit}
        </strong>
        <span className="raw-hint">
          +{allowL} L · +{allowB} B · +{allowH} H {unit}
        </span>
      </div>

      <div className="preset-row">
        <span className="preset-label">Presets</span>
        {PRESETS.map((preset, index) => (
          <button
            key={preset.label}
            type="button"
            className="pill-button"
            style={{ padding: '0.35rem 0.7rem', fontSize: '0.75rem' }}
            onClick={() => onApplyPreset(preset.l, preset.b, preset.h)}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
