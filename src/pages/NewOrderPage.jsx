import React, { useMemo, useState } from 'react';
import Header from '../components/Header';
import OrderHeader from '../components/order/OrderHeader';
import PlateTabs from '../components/order/PlateTabs';
import PlateForm from '../components/order/PlateForm';
import OrderActionsBar from '../components/order/OrderActionsBar';
import OrderSummary from '../components/order/OrderSummary';
import OrderReviewModal from '../components/order/OrderReviewModal';
import PlateViewer3D from '../components/PlateViewer3D';
import CostBreakdownCard from '../components/CostBreakdownCard';
import SpecSheetModal from '../components/SpecSheetModal';
import ReferenceViewerModal from '../components/ReferenceViewerModal';
import useOrderDraft, {
  makePlate,
  resolvePlate,
  COPY_SAME,
  COPY_CUSTOM
} from '../hooks/useOrderDraft';
import { calculateMachiningCost, UNITS } from '../utils/costingCalculator';

const todayLabel = () =>
  new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

export default function NewOrderPage() {
  const { state, dispatch } = useOrderDraft();
  const { header, unit, plates } = state;

  const [errors, setErrors] = useState({});
  const [reviewOpen, setReviewOpen] = useState(false);
  const [specOpen, setSpecOpen] = useState(false);
  const [refOpen, setRefOpen] = useState(false);

  const first = plates[0];
  const active = plates.find((p) => p.id === state.activePlateId) || first;
  const activeIndex = plates.findIndex((p) => p.id === active.id);
  const activeResolved = resolvePlate(active, first);
  const activeCosting = calculateMachiningCost({ ...activeResolved, unit });

  const rows = useMemo(
    () =>
      plates.map((plate, index) => {
        const resolved = resolvePlate(plate, first);
        const costing = calculateMachiningCost({ ...resolved, unit });
        const qty = parseInt(resolved.quantity, 10) || 1;
        return {
          plate,
          resolved,
          costing,
          qty,
          index,
          lineTotal: (costing.totalCost || 0) * qty
        };
      }),
    [plates, first, unit]
  );

  const orderTotal = rows.reduce((sum, row) => sum + row.lineTotal, 0);

  const updatePlate = (id, patch) => dispatch({ type: 'UPDATE_PLATE', id, patch });

  const handleUnitChange = (nextUnit) => dispatch({ type: 'SET_UNIT', unit: nextUnit });

  const handleApplyPreset = (id) => (presetL, presetB, presetH) => {
    const factor = UNITS[unit]?.factorToMm || 1;
    updatePlate(id, {
      length: String(parseFloat((presetL / factor).toFixed(2))),
      breadth: String(parseFloat((presetB / factor).toFixed(2))),
      height: String(parseFloat((presetH / factor).toFixed(2)))
    });
  };

  const handleAddPlate = () => {
    const plate = makePlate({
      copyMode: COPY_SAME,
      length: first.length,
      breadth: first.breadth,
      height: first.height
    });
    dispatch({ type: 'ADD_PLATE', plate });
    setErrors((prev) => ({ ...prev, plates: {} }));
  };

  const handleCopyModeChange = (id, mode) => {
    if (mode === COPY_CUSTOM) {
      updatePlate(id, {
        copyMode: mode,
        material: first.material,
        description: first.description,
        accuracy: first.accuracy,
        finish: first.finish,
        chamfer: first.chamfer,
        grindingRequired: first.grindingRequired,
        grindingType: first.grindingType,
        grindingAccuracy: first.grindingAccuracy,
        quantity: first.quantity
      });
    } else {
      updatePlate(id, { copyMode: mode });
    }
  };

  const validate = () => {
    const next = {};

    if (!header.customerOrderNo.trim()) {
      next.customerOrderNo = 'Enter the customer order number';
    }
    if (!header.enteredByName.trim()) {
      next.enteredByName = 'Enter who is placing this order';
    }

    const plateErrors = {};
    plates.forEach((plate, index) => {
      const ok =
        parseFloat(plate.length) > 0 &&
        parseFloat(plate.breadth) > 0 &&
        parseFloat(plate.height) > 0;
      if (!ok) plateErrors[plate.id] = `Plate ${index + 1}: enter length, breadth and height`;
    });
    if (Object.keys(plateErrors).length > 0) next.plates = plateErrors;

    return next;
  };

  const handleSubmit = () => {
    const next = validate();
    setErrors(next);

    if (next.plates) {
      const firstBad = plates.find((plate) => next.plates[plate.id]);
      if (firstBad) dispatch({ type: 'SET_ACTIVE', id: firstBad.id });
      return;
    }
    if (Object.keys(next).length > 0) return;

    setReviewOpen(true);
  };

  const buildPayload = () => ({
    orderNumber: header.customerOrderNo.trim(),
    orderDate: new Date().toISOString().slice(0, 10),
    enteredBy: header.enteredByName.trim(),
    unit,
    plates: rows.map((row, index) => ({
      plate: index + 1,
      copyMode: row.plate.copyMode,
      dimensions: {
        length: row.plate.length,
        breadth: row.plate.breadth,
        height: row.plate.height
      },
      material: row.resolved.material,
      description: row.resolved.description,
      accuracy: row.resolved.accuracy,
      finish: row.resolved.finish,
      chamfer: row.resolved.chamfer,
      grinding: row.resolved.grindingRequired
        ? { type: row.resolved.grindingType, accuracy: row.resolved.grindingAccuracy }
        : null,
      quantity: row.qty,
      unitPrice: row.costing.totalCost,
      lineTotal: row.lineTotal,
      weightKg: row.costing.weightKg,
      rawDimensionsMm: row.costing.dimensionsRawMm
    })),
    orderTotal
  });

  const handleDownload = () => {
    const payload = buildPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `order-${payload.orderNumber || 'draft'}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-container">
      <Header
        unit={unit}
        onUnitChange={handleUnitChange}
        onOpenReference={() => setRefOpen(true)}
        onOpenSpecSheet={() => setSpecOpen(true)}
      />

      <main className="main-content">
        <OrderHeader
          dateLabel={todayLabel()}
          orderNo={header.customerOrderNo}
          enteredBy={header.enteredByName}
          onChangeOrderNo={(value) => dispatch({ type: 'SET_HEADER', patch: { customerOrderNo: value } })}
          onChangeEnteredBy={(value) => dispatch({ type: 'SET_HEADER', patch: { enteredByName: value } })}
          errors={errors}
        />

        <PlateTabs
          plates={plates}
          activeId={active.id}
          onSelect={(id) => dispatch({ type: 'SET_ACTIVE', id })}
          onRemove={(id) => dispatch({ type: 'REMOVE_PLATE', id })}
        />

        <div className="grid-workspace">
          <div className="order-main">
            <PlateForm
              key={active.id}
              plate={active}
              index={activeIndex}
              resolved={activeResolved}
              costing={activeCosting}
              unit={unit}
              error={errors.plates?.[active.id]}
              onChange={(field, value) => updatePlate(active.id, { [field]: value })}
              onCopyModeChange={(mode) => handleCopyModeChange(active.id, mode)}
              onApplyPreset={handleApplyPreset(active.id)}
            />

            <OrderActionsBar onAddPlate={handleAddPlate} onSubmit={handleSubmit} />
          </div>

          <aside className="order-side">
            <PlateViewer3D
              length={activeCosting.dimensionsFinishedMm.l}
              breadth={activeCosting.dimensionsFinishedMm.b}
              height={activeCosting.dimensionsFinishedMm.h}
              rawLength={activeCosting.dimensionsRawMm.l}
              rawBreadth={activeCosting.dimensionsRawMm.b}
              rawHeight={activeCosting.dimensionsRawMm.h}
              unit="mm"
              material={activeResolved.material}
              chamfer={activeResolved.chamfer}
              grindingRequired={activeResolved.grindingRequired}
              grindingType={activeResolved.grindingType}
              description={activeResolved.description}
            />

            <CostBreakdownCard
              showActions={false}
              costing={activeCosting}
              material={activeResolved.material}
              description={activeResolved.description}
              accuracy={activeResolved.accuracy}
              finish={activeResolved.finish}
              chamfer={activeResolved.chamfer}
              grindingRequired={activeResolved.grindingRequired}
              grindingType={activeResolved.grindingType}
              grindingAccuracy={activeResolved.grindingAccuracy}
              quantity={activeResolved.quantity}
              onChangeQuantity={(qty) => updatePlate(active.id, { quantity: qty })}
              onOpenSpecSheet={() => setSpecOpen(true)}
            />

            <OrderSummary
              rows={rows}
              total={orderTotal}
              activeId={active.id}
              onSelect={(id) => dispatch({ type: 'SET_ACTIVE', id })}
            />
          </aside>
        </div>
      </main>

      <OrderReviewModal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        header={header}
        dateLabel={todayLabel()}
        unit={unit}
        rows={rows}
        total={orderTotal}
        onDownload={handleDownload}
      />

      <SpecSheetModal
        isOpen={specOpen}
        onClose={() => setSpecOpen(false)}
        costing={activeCosting}
        length={active.length}
        breadth={active.breadth}
        height={active.height}
        unit={unit}
        material={activeResolved.material}
        description={activeResolved.description}
        accuracy={activeResolved.accuracy}
        finish={activeResolved.finish}
        chamfer={activeResolved.chamfer}
        grindingRequired={activeResolved.grindingRequired}
        grindingType={activeResolved.grindingType}
        grindingAccuracy={activeResolved.grindingAccuracy}
        quantity={activeResolved.quantity}
      />

      <ReferenceViewerModal isOpen={refOpen} onClose={() => setRefOpen(false)} />
    </div>
  );
}
