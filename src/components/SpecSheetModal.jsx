import React from 'react';
import { X, Printer, ShieldCheck, Download, Check } from 'lucide-react';
import { MATERIALS, DESCRIPTIONS, ACCURACY_OPTIONS } from '../utils/costingCalculator';

export default function SpecSheetModal({
  isOpen,
  onClose,
  jobId = 'JOB-2026-891',
  costing,
  length,
  breadth,
  height,
  unit,
  material,
  description,
  accuracy,
  finish,
  chamfer,
  grindingRequired,
  grindingType,
  grindingAccuracy,
  quantity
}) {
  if (!isOpen) return null;

  const mat = MATERIALS[material] || MATERIALS.MS;
  const descObj = DESCRIPTIONS.find((d) => d.id === description);
  const accObj = ACCURACY_OPTIONS.find((a) => a.id === accuracy);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          id="btn-close-modal"
          type="button"
          className="modal-close-btn"
          onClick={onClose}
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div style={{ borderBottom: '2px solid var(--accent-cyan)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-cyan)', letterSpacing: '0.1em' }}>
                TOOLROOM JOB SPECIFICATION SHEET
              </span>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.6rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                Plate Machining Order #{jobId}
              </h2>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Date: {new Date().toLocaleDateString('en-GB')}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>
                Status: Ready for Production
              </div>
            </div>
          </div>
        </div>

        {/* Specifications Table */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            A. Plate Engineering & Cutting Stock Dimensions
          </h3>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.875rem',
              background: 'var(--bg-input)',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden'
            }}
          >
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)', width: '38%' }}>Part Description:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{descObj?.label || description}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Raw Material:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {mat.name} (Density: {mat.densityGcm3} g/cm³)
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(56, 189, 248, 0.05)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Final Finish Size:</td>
                <td style={{ padding: '0.65rem 1rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                  {length} × {breadth} × {height} {unit} ({costing.dimensionsFinishedMm?.l} × {costing.dimensionsFinishedMm?.b} × {costing.dimensionsFinishedMm?.h} mm)
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Machining Allowance:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 600, color: 'var(--accent-emerald)' }}>
                  +5mm Length • +5mm Breadth • +2mm Thickness (Auto-Applied)
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', background: 'rgba(249, 115, 22, 0.05)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Raw Cutting Blank Size:</td>
                <td style={{ padding: '0.65rem 1rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-orange)' }}>
                  {costing.dimensionsRawInActiveUnit?.l} × {costing.dimensionsRawInActiveUnit?.b} × {costing.dimensionsRawInActiveUnit?.h} {unit} ({costing.dimensionsRawMm?.l} × {costing.dimensionsRawMm?.b} × {costing.dimensionsRawMm?.h} mm)
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Raw Stock Weight:</td>
                <td style={{ padding: '0.65rem 1rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {costing.weightKg} kg (Finished Part: {costing.finishedWeightKg} kg)
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Dimensional Tolerance:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{accObj?.label || accuracy}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Surface Finish:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 600, textTransform: 'capitalize', color: 'var(--text-primary)' }}>{finish} Finish</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Machine Chamfer:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 600, color: chamfer ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                  {chamfer ? 'YES (1×45° bevel on perimeter edges)' : 'NO (Standard deburred)'}
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Top / Bottom Grinding:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 600, color: grindingRequired ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                  {grindingRequired
                    ? `YES — ${grindingType === 'rotary' ? 'Rotary Grinding' : 'Surface Grinding'} (Tolerance: ${grindingAccuracy} mm)`
                    : 'NO'}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '0.65rem 1rem', color: 'var(--text-muted)' }}>Batch Quantity:</td>
                <td style={{ padding: '0.65rem 1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{quantity} Unit(s)</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Costing Summary Box */}
        <div
          style={{
            background: 'var(--bg-input)',
            padding: '1.25rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            marginBottom: '1.5rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                Grand Total Job Estimate
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Includes raw plate stock ({costing.dimensionsRawMm?.l}×{costing.dimensionsRawMm?.b}×{costing.dimensionsRawMm?.h} mm), face milling, grinding & QC
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                ₹{(costing.totalCost * quantity).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            id="btn-print-specs"
            type="button"
            className="btn-primary"
            style={{ width: 'auto', padding: '0.65rem 1.25rem' }}
            onClick={handlePrint}
          >
            <Printer size={16} />
            <span>Print Job Card</span>
          </button>
          <button
            id="btn-close-modal-bottom"
            type="button"
            className="btn-secondary"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
