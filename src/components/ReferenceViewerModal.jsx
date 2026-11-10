import React, { useState } from 'react';
import { X, FileText, CheckCircle, ExternalLink } from 'lucide-react';

export default function ReferenceViewerModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('notes');

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: 850 }} onClick={(e) => e.stopPropagation()}>
        <button
          id="btn-close-ref-modal"
          type="button"
          className="modal-close-btn"
          onClick={onClose}
        >
          <X size={20} />
        </button>

        <div style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem', marginBottom: '1.25rem' }}>
          <div className="glass-panel-title" style={{ fontSize: '1.3rem' }}>
            <FileText size={22} color="var(--accent-cyan)" />
            <span>Handwritten Reference Notes (IMG_0670.JPG & IMG_0671.JPG)</span>
          </div>
          <div className="glass-panel-subtitle">
            Source parameters and costing formulas transcribed directly from the notebook
          </div>
        </div>

        {/* Tab switch */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <button
            id="tab-btn-specs"
            type="button"
            className={`pill-button ${activeTab === 'notes' ? 'active' : ''}`}
            onClick={() => setActiveTab('notes')}
          >
            Machining Specifications (IMG_0670.JPG)
          </button>
          <button
            id="tab-btn-costing"
            type="button"
            className={`pill-button ${activeTab === 'costing' ? 'active' : ''}`}
            onClick={() => setActiveTab('costing')}
          >
            Costing & Rates (IMG_0671.JPG)
          </button>
        </div>

        {/* Content based on active tab */}
        {activeTab === 'notes' ? (
          <div
            style={{
              background: 'var(--bg-input)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.825rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
              maxHeight: '55vh',
              overflowY: 'auto',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ color: 'var(--accent-cyan)', fontWeight: 'bold', marginBottom: '0.5rem' }}>
              SOURCE DOCUMENT: IMG_0670.JPG
            </div>
            <div>=======================================================</div>
            <div>[TITLE]: Plate machining online Order</div>
            <div>[UNITS]: mm / inch / cm / m</div>
            <div>[SIZE]: [ L * B * H ] with 3D diagram (Length, Breadth, Height/thickness)</div>
            <div>[ACCURACY]: ±1 mm / ±0.5 mm / ±0.1 mm</div>
            <div>[FINISH]: milling / shaping</div>
            <div>[TOP/BOTTOM GRINDING]: Surface / Rotary</div>
            <div>[MACHINE CHAMFER]: Y / N</div>
            <div>[RAW MATERIAL]: MS / steel EN8 / Aluminium</div>
            <div>[DESCRIPTION NAME]: Punch / cavity / Back plate</div>
            <div>[TOP/BOTTOM GRINDING REQUIRED]: Y / N</div>
            <div>[TOP/BOTTOM GRINDING ACCURACY]: 0.1 / 0.02</div>
            <div>=======================================================</div>
            <div style={{ marginTop: '0.75rem', color: 'var(--accent-emerald)' }}>
              ✓ All 10 parameters are integrated into interactive form controls with live CAD 3D preview.
            </div>
          </div>
        ) : (
          <div
            style={{
              background: 'var(--bg-input)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.825rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
              maxHeight: '55vh',
              overflowY: 'auto',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ color: 'var(--accent-orange)', fontWeight: 'bold', marginBottom: '0.5rem' }}>
              SOURCE DOCUMENT: IMG_0671.JPG - COSTING FORMULA
            </div>
            <div>=======================================================</div>
            <div>Heading: Costing</div>
            <div style={{ marginTop: '0.5rem' }}>
              <strong>(1) Weight of Raw plate</strong>
              <div style={{ color: 'var(--text-muted)', marginLeft: '1rem' }}>
                Formula: Volume (cm³) × Density (g/cm³) / 1000 = Weight in kg
                <br />
                Multiplied by material rate per kg (MS: ₹78/kg, EN8: ₹115/kg, Al: ₹320/kg)
              </div>
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <strong>(2) Top/bottom size in inches. 2 Rs. / sq. inch</strong>
              <div style={{ color: 'var(--text-muted)', marginLeft: '1rem' }}>
                Formula: (Length in inches × Breadth in inches) × 2 faces × ₹2.00 / sq. inch
              </div>
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <strong>(3) Grinding 3 Rs./inch. Top/bottom</strong>
              <div style={{ color: 'var(--text-muted)', marginLeft: '1rem' }}>
                Formula: Applied to top & bottom surfaces when grinding is selected (₹3.00/sq. inch for 0.1mm, ₹4.50/sq. inch for 0.02mm)
              </div>
            </div>
            <div>=======================================================</div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
          <button
            id="btn-close-ref-modal-bottom"
            type="button"
            className="btn-secondary"
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
