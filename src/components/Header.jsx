import React from 'react';
import { Layers, FileText, Printer, HelpCircle, ShieldCheck } from 'lucide-react';
import { UNITS } from '../utils/costingCalculator';

export default function Header({
  unit,
  onUnitChange,
  orderNumber = 'ORD-2026-891',
  onOpenReference,
  onOpenSpecSheet
}) {
  return (
    <header
      style={{
        borderBottom: '1px solid var(--border-subtle)',
        background: 'rgba(10, 13, 20, 0.92)',
        backdropFilter: 'blur(16px)',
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
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2) 0%, rgba(2, 132, 199, 0.4) 100%)',
              border: '1px solid var(--accent-cyan)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(56, 189, 248, 0.25)'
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
                  color: '#ffffff'
                }}
              >
                Plate Machining Online Order
              </h1>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '0.15rem 0.45rem',
                  background: 'rgba(56, 189, 248, 0.15)',
                  color: 'var(--accent-cyan)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: 'var(--radius-full)'
                }}
              >
                PORTAL
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>Job #{orderNumber}</span>
              <span>•</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldCheck size={12} color="var(--accent-emerald)" /> ISO 9001 Toolroom Certified
              </span>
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
                  color: unit === u ? '#051424' : 'var(--text-secondary)',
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
