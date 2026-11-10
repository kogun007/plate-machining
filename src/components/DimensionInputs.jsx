import React from 'react';
import { Box, Sliders, Layers, PlusCircle, CheckCircle, ArrowRight } from 'lucide-react';
import { DEFAULT_RAW_ALLOWANCE_MM, UNITS } from '../utils/costingCalculator';

const PRESETS = [
  { label: 'Compact (150×100×20)', l: 150, b: 100, h: 20 },
  { label: 'Standard (200×150×25)', l: 200, b: 150, h: 25 },
  { label: 'Heavy Tool (300×200×32)', l: 300, b: 200, h: 32 },
  { label: 'Die Block (400×250×45)', l: 400, b: 250, h: 45 }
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
            <Box size={20} color="var(--accent-cyan)" />
            <span>Final Finish Size [ L × B × H ]</span>
          </div>
          <div className="glass-panel-subtitle">
            Enter your required finished dimensions; +5mm (L), +5mm (B), and +2mm (H) raw stock allowance is added automatically
          </div>
        </div>
      </div>

      {/* Inputs Grid */}
      <div className="dimension-grid" style={{ marginBottom: '1.25rem' }}>
        {/* Length (L) */}
        <div className="input-group">
          <label className="input-label" htmlFor="input-length">
            <span>Finished Length (L)</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>+5mm Raw Margin</span>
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
              required
            />
            <span className="unit-tag">{unit}</span>
          </div>
        </div>

        {/* Breadth (B) */}
        <div className="input-group">
          <label className="input-label" htmlFor="input-breadth">
            <span>Finished Breadth (B)</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>+5mm Raw Margin</span>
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
              required
            />
            <span className="unit-tag">{unit}</span>
          </div>
        </div>

        {/* Height (H) / Thickness */}
        <div className="input-group">
          <label className="input-label" htmlFor="input-height">
            <span>Finished Height (H)</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-orange)' }}>+2mm Thickness Margin</span>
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
              required
            />
            <span className="unit-tag">{unit}</span>
          </div>
        </div>
      </div>

      {/* Raw Cutting Stock Allowance Card (Added by default for every order) */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.08) 0%, rgba(16, 185, 129, 0.06) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          borderRadius: 'var(--radius-md)',
          padding: '0.9rem 1.1rem',
          marginBottom: '1.25rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <PlusCircle size={16} color="var(--accent-cyan)" />
            <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Standard Raw Stock Allowance (Auto-Applied)
            </span>
          </div>
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '0.15rem 0.5rem',
              background: 'rgba(16, 185, 129, 0.15)',
              color: 'var(--accent-emerald)',
              borderRadius: 'var(--radius-full)',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}
          >
            DEFAULT FOR EVERY ORDER
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.8rem' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Allowance Applied: </span>
            <strong style={{ color: 'var(--accent-cyan)' }}>+{allowL} {unit} L</strong> •{' '}
            <strong style={{ color: 'var(--accent-cyan)' }}>+{allowB} {unit} B</strong> •{' '}
            <strong style={{ color: 'var(--accent-orange)' }}>+{allowH} {unit} H</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Calculated Raw Blank: </span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: '#ffffff' }}>
              {rawDimensions?.l} × {rawDimensions?.b} × {rawDimensions?.h} {unit}
            </strong>
          </div>
        </div>
      </div>

      {/* Quick Stock Size Presets */}
      <div style={{ marginBottom: '1.25rem' }}>
        <div className="section-label" style={{ fontSize: '0.75rem', marginBottom: '0.4rem' }}>
          <span>Quick Standard Finish Sizes</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          {PRESETS.map((p, idx) => (
            <button
              key={idx}
              id={`btn-preset-${idx}`}
              type="button"
              className="pill-button"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.775rem' }}
              onClick={() => onApplyPreset(p.l, p.b, p.h)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2D Isometric Engineering Diagram with Finish vs Raw Callouts */}
      <div
        style={{
          background: 'rgba(12, 18, 30, 0.75)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
            Reference Schematic Diagram & Machining Margins
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
            <span style={{ color: 'var(--accent-cyan)' }}>■ Blue solid</span>: Finished part ({length}×{breadth}×{height} {unit})<br />
            <span style={{ color: 'var(--accent-orange)' }}>■ Orange dashed</span>: Raw blank size (+5mm L, +5mm B, +2mm H)
          </div>
        </div>

        {/* Isometric SVG Drawing */}
        <div style={{ width: 190, height: 105 }}>
          <svg viewBox="0 0 190 105" style={{ width: '100%', height: '100%' }}>
            {/* Outer Raw Envelope (Dashed) */}
            <polygon
              points="90,10 156,33 90,56 24,33"
              fill="none"
              stroke="#f97316"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <polygon
              points="24,33 90,56 90,88 24,65"
              fill="none"
              stroke="#f97316"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <polygon
              points="90,56 156,33 156,65 90,88"
              fill="none"
              stroke="#f97316"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Finished Part (Inner Solid) */}
            <polygon
              points="90,15 150,35 90,55 30,35"
              fill="rgba(56, 189, 248, 0.16)"
              stroke="var(--accent-cyan)"
              strokeWidth="1.5"
            />
            <polygon
              points="30,35 90,55 90,85 30,65"
              fill="rgba(56, 189, 248, 0.08)"
              stroke="var(--accent-cyan)"
              strokeWidth="1.5"
            />
            <polygon
              points="90,55 150,35 150,65 90,85"
              fill="rgba(56, 189, 248, 0.12)"
              stroke="var(--accent-cyan)"
              strokeWidth="1.5"
            />

            {/* Dimension Callout L */}
            <text x="25" y="70" fill="#38bdf8" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
              L: {length} (+5)
            </text>

            {/* Dimension Callout B */}
            <text x="130" y="70" fill="#38bdf8" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
              B: {breadth} (+5)
            </text>

            {/* Dimension Callout H (thickness) */}
            <text x="156" y="52" fill="#f97316" fontSize="10" fontFamily="JetBrains Mono" fontWeight="bold">
              H: {height} (+2)
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
