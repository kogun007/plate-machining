import React from 'react';
import { Layers, FileText, Printer } from 'lucide-react';
import { UNITS } from '../utils/costingCalculator';

export default function Header({
  unit,
  onUnitChange,
  onOpenReference,
  onOpenSpecSheet
}) {
  return (
    <header
      style={{
        borderBottom: '2px solid var(--border-strong)',
        background: 'var(--bg-card)',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}
    >
      <div
        style={{
          maxWidth: 1500,
          margin: '0 auto',
          padding: '0.85rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        {/* Brand & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              width: 42,
              height: 42,
              background: 'var(--accent-cyan-glow)',
              border: '2px solid var(--accent-cyan)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Layers size={22} color="var(--accent-cyan)" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  letterSpacing: '0.01em',
                  color: 'var(--text-primary)'
                }}
              >
                Plate Machining Online Order
              </h1>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Multi-plate order · prices in ₹
            </div>
          </div>
        </div>

        {/* Global Controls & Unit Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {/* Unit Switcher (mm / inch / cm / m from IMG_0670.JPG) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: 'var(--bg-input)',
              padding: '0.3rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                padding: '0 0.5rem',
                textTransform: 'uppercase'
              }}
            >
              Unit
            </span>
            {Object.keys(UNITS).map((u) => (
              <button
                key={u}
                id={`btn-unit-${u}`}
                type="button"
                onClick={() => onUnitChange(u)}
                style={{
                  background: unit === u ? 'var(--accent-cyan)' : 'transparent',
                  color: unit === u ? '#ffffff' : 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.775rem',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
              >
                {u}
              </button>
            ))}
          </div>

          {/* Reference Notes & Spec Sheet Buttons */}
          <button
            id="btn-view-notes"
            type="button"
            className="btn-secondary"
            onClick={onOpenReference}
            title="View original handwritten notes reference"
          >
            <FileText size={15} />
            <span>Notes Ref</span>
          </button>

          <button
            id="btn-open-specsheet"
            type="button"
            className="btn-secondary"
            onClick={onOpenSpecSheet}
            title="Open printable engineering job sheet"
          >
            <Printer size={15} />
            <span>Spec Sheet</span>
          </button>
        </div>
      </div>
    </header>
  );
}
