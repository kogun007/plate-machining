import React, { useState } from 'react';
import { Check, Copy, Mail, MessageCircle } from 'lucide-react';
import { MATERIALS } from '../../utils/costingCalculator';

const money = (value) => `₹${(value || 0).toLocaleString('en-IN')}`;

function buildQuoteText(order) {
  const lines = [
    'Plate Machining — Quotation',
    `Customer order no: ${order.customerOrderNo}`,
    `Order date: ${order.orderDate}`,
    `Our acceptance no: ${order.acceptanceNo || '—'}`,
    `Order entered by: ${order.enteredByName}`,
    '',
    'Plates:'
  ];

  (order.plates || []).forEach((plate, index) => {
    const process = [
      plate.description,
      `accuracy ±${plate.accuracy}`,
      plate.finish,
      plate.chamfer ? 'chamfer' : null,
      plate.grindingRequired
        ? `${plate.grindingType} grinding ${plate.grindingAccuracy} mm`
        : null
    ]
      .filter(Boolean)
      .join(' · ');

    lines.push(`${index + 1}. ${plate.length} × ${plate.breadth} × ${plate.height} ${order.unit}`);
    lines.push(`   ${MATERIALS[plate.material]?.name || plate.material} · ${process}`);
    lines.push(
      `   Qty ${plate.quantity} · Unit ${money(plate.unitPrice)} · Line ${money(plate.lineTotal)}`
    );
  });

  lines.push('', `Order total: ${money(order.total)}`);
  return lines.join('\n');
}

export default function QuoteShare({ order, user }) {
  const [copied, setCopied] = useState(false);

  const text = buildQuoteText(order);
  const phone = String(user?.phone || order.customerPhone || '').replace(/\D/g, '');
  const email = String(user?.email || order.customerEmail || '').trim();

  const whatsappUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : null;
  const mailUrl = email
    ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
        `Quotation ${order.acceptanceNo || order.customerOrderNo}`
      )}&body=${encodeURIComponent(text)}`
    : null;

  const copyQuote = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="quote-share glass-panel">
      <h3>Send this quotation</h3>
      <p>
        Opens WhatsApp or your mail app with the full plate list and per-plate quotes already filled
        in — no third-party service or subscription needed.
      </p>
      <div className="quote-share-actions">
        {whatsappUrl ? (
          <a className="btn-primary" href={whatsappUrl} target="_blank" rel="noreferrer">
            <MessageCircle size={15} />
            <span>Send on WhatsApp</span>
          </a>
        ) : (
          <span className="quote-share-hint">Add a WhatsApp number on the dashboard to enable sharing.</span>
        )}
        {mailUrl && (
          <a className="btn-secondary" href={mailUrl}>
            <Mail size={15} />
            <span>Email quote</span>
          </a>
        )}
        <button type="button" className="btn-secondary" onClick={copyQuote}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          <span>{copied ? 'Copied' : 'Copy quote text'}</span>
        </button>
      </div>
    </div>
  );
}
