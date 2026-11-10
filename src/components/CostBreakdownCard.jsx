import React, { useState } from 'react';
import {
  Calculator,
  Check,
  Download,
  Copy,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Scale
} from 'lucide-react';
import { MATERIALS } from '../utils/costingCalculator';

export default function CostBreakdownCard({
  costing,
  material,
  description,
  accuracy,
  finish,
  chamfer,
  grindingRequired,
  grindingType,
  grindingAccuracy,
  quantity,
  onChangeQuantity,
  onOpenSpecSheet,
  showActions = true
}) {
  const [copied, setCopied] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const mat = MATERIALS[material] || MATERIALS.MS;
  const singleCost = costing.totalCost || 0;
  const qty = parseInt(quantity, 10) || 1;
  const grandTotal = singleCost * qty;

  const handleCopyJson = () => {
    const data = {
      description,
      material: mat.name,
      finishedDimensionsMm: costing.dimensionsFinishedMm,
      rawStockAllowanceMm: costing.allowanceMm,
      rawBlankDimensionsMm: costing.dimensionsRawMm,
      finishedWeightKg: costing.finishedWeightKg,
      rawPlateWeightKg: costing.weightKg,
      accuracy,
      finish,
      chamfer,
      grinding: grindingRequired
        ? { type: grindingType, accuracy: grindingAccuracy }
        : false,
      costingBreakdown: {
        rawPlateCost: costing.rawPlateCost,
        topBottomMachiningCost: costing.machiningCost,
        grindingCost: costing.grindingCost,
        chamferCost: costing.chamferCost,
        unitTotal: singleCost,
        quantity: qty,
        grandTotal: grandTotal
      }
    };
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePlaceOrder = () => {
    setOrderPlaced(true);
    setTimeout(() => setOrderPlaced(false), 4000);
  };

  return (
    <div className="glass-panel" style={{ borderTop: '3px solid var(--accent-cyan)' }}>
      <div className="glass-panel-header">
        <div>
          <div className="glass-panel-title">
            <Calculator size={20} color="var(--accent-cyan)" />
            <span>Plate Cost Breakdown</span>
          </div>
          <div className="glass-panel-subtitle">
            Includes default +5mm L, +5mm B, +2mm H raw cutting allowance
          </div>
        </div>
      </div>

      {/* Highlight Box */}
      <div className="costing-highlight">
        <div>
          <div className="costing-label">Estimated Job Cost</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Includes raw plate, machining, & grinding
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="costing-amount">
            ₹{grandTotal.toLocaleString('en-IN')}
          </div>
          {qty > 1 && (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              (₹{singleCost.toLocaleString('en-IN')} per plate × {qty} pcs)
            </div>
          )}
        </div>
      </div>

      {/* Quantity & Lead Time Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem',
          padding: '0.65rem 0.85rem',
          background: 'var(--bg-input)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Batch Quantity:
          </span>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            {[1, 2, 4, 10].map((q) => (
              <button
                key={q}
                id={`btn-qty-${q}`}
                type="button"
                onClick={() => onChangeQuantity(q)}
                style={{
                  background: qty === q ? 'var(--accent-cyan)' : 'var(--bg-elevated)',
                  color: qty === q ? '#051424' : 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.2rem 0.6rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.775rem', color: 'var(--accent-emerald)' }}>
          <Clock size={14} />
          <span>Est. Dispatch: {costing.estimatedDays} Days</span>
        </div>
      </div>

      {/* Itemized Cost Breakdown Formula (from IMG_0671.JPG) */}
      <div className="cost-breakdown-list">
        {/* 1. Weight of Raw plate */}
        <div className="cost-row">
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              1. Weight of Raw Plate (with Allowance)
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
              Raw Blank: {costing.dimensionsRawMm?.l}×{costing.dimensionsRawMm?.b}×{costing.dimensionsRawMm?.h} mm (+5mm L, +5mm B, +2mm H)
              <br />
              Raw Wt: <strong>{costing.weightKg} kg</strong> (Finished: {costing.finishedWeightKg} kg) @ ₹{mat.ratePerKg}/kg
            </div>
          </div>
          <div className="cost-row-val">₹{costing.rawPlateCost?.toLocaleString('en-IN')}</div>
        </div>

        {/* 2. Top / Bottom size in inches (2 Rs. / sq. inch) */}
        <div className="cost-row">
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              2. Top / Bottom Machining ({finish})
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
              {costing.totalTopBottomSqInch} sq. inch total @ ₹2 / sq. inch (Tolerance: {accuracy})
            </div>
          </div>
          <div className="cost-row-val">₹{costing.machiningCost?.toLocaleString('en-IN')}</div>
        </div>

        {/* 3. Grinding Top / Bottom (3 Rs. / inch or sq. inch) */}
        <div className="cost-row">
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              3. Top / Bottom Grinding
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
              {grindingRequired
                ? `${grindingType} grinding @ ₹${grindingAccuracy === '0.02' ? '4.5' : '3.0'}/sq. inch (${grindingAccuracy}mm)`
                : 'Not requested'}
            </div>
          </div>
          <div className="cost-row-val">
            {grindingRequired ? `₹${costing.grindingCost?.toLocaleString('en-IN')}` : '₹0'}
          </div>
        </div>

        {/* 4. Machine Chamfer */}
        <div className="cost-row">
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              4. Edge Chamfering
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
              {chamfer ? '4-Edge Perimeter 1×45° bevel' : 'Standard deburred edges'}
            </div>
          </div>
          <div className="cost-row-val">
            {chamfer ? `₹${costing.chamferCost?.toLocaleString('en-IN')}` : '₹0'}
          </div>
        </div>

        {/* 5. Quality Inspection & Packaging */}
        <div className="cost-row">
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              5. Precision Quality Check
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
              Vernier & micrometric verification report included
            </div>
          </div>
          <div className="cost-row-val">₹{costing.handlingAndPackaging?.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Action Buttons */}
      {showActions && (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <button
          id="btn-place-order"
          type="button"
          className="btn-primary"
          onClick={handlePlaceOrder}
        >
          {orderPlaced ? (
            <>
              <Check size={18} />
              <span>Order Request Confirmed!</span>
            </>
          ) : (
            <>
              <span>Submit Machining Order</span>
              <ArrowRight size={18} />
            </>
          )}
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <button
            id="btn-download-spec"
            type="button"
            className="btn-secondary"
            style={{ justifyContent: 'center' }}
            onClick={onOpenSpecSheet}
          >
            <Download size={14} />
            <span>Job Card Spec</span>
          </button>

          <button
            id="btn-copy-json"
            type="button"
            className="btn-secondary"
            style={{ justifyContent: 'center' }}
            onClick={handleCopyJson}
          >
            {copied ? <Check size={14} color="var(--accent-emerald)" /> : <Copy size={14} />}
            <span>{copied ? 'Copied Specs!' : 'Copy JSON'}</span>
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
